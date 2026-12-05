import {
  THINKING_TOOL_NAME,
  ATTACHED_IMAGE_PATTERN,
  STEER_NOTE_PATTERN,
  TOOL_DETAIL_ARGUMENTS,
  TOOL_DETAIL_LENGTH,
  type ToolUse,
  type HermesMessage,
  type Message,
  type RunEvent,
  type ServerSentEvent,
} from './chat.model.js';

/**
 * Splits a server-sent-event stream into its events. Frames are separated by a blank line and may
 * arrive cut anywhere, so the unfinished tail is carried to the next chunk. Comment frames
 * (Hermes' `: keepalive`) carry no data and are dropped.
 */
export async function* serverSentEvents(
  body: ReadableStream<Uint8Array>,
): AsyncGenerator<ServerSentEvent> {
  const decoder = new TextDecoder();
  let unfinished = '';

  for await (const chunk of body) {
    const frames = (unfinished + decoder.decode(chunk, { stream: true })).split('\n\n');

    unfinished = frames.pop() ?? '';

    for (const frame of frames) {
      const serverSentEvent = parseFrame(frame);

      if (serverSentEvent) {
        yield serverSentEvent;
      }
    }
  }
}

function parseFrame(frame: string): ServerSentEvent | null {
  let event = 'message';
  const dataLines: string[] = [];

  for (const line of frame.split('\n')) {
    if (line.startsWith('event:')) {
      event = line.slice(6).trim();
    } else if (line.startsWith('data:')) {
      dataLines.push(line.slice(5).trimStart());
    }
  }

  return dataLines.length > 0 ? { event, data: dataLines.join('\n') } : null;
}

/**
 * Chooses what the PWA is told about one Hermes stream event: text and thinking as they are
 * written, each tool as it starts and ends, and how the run ended. Bookkeeping events
 * (`message.started`, `run.completed`, which repeats `assistant.completed`) map to nothing.
 */
export function runEvent(serverSentEvent: ServerSentEvent): RunEvent | null {
  const payload = parsePayload(serverSentEvent.data);

  switch (serverSentEvent.event) {
    case 'run.started':
      return { type: 'started', runId: text(payload.run_id) || null };
    case 'assistant.delta':
      return { type: 'delta', text: text(payload.delta) };
    case 'tool.progress':
      return payload.tool_name === THINKING_TOOL_NAME
        ? { type: 'thinking', text: text(payload.delta) }
        : null;
    case 'tool.started':
    case 'tool.completed':
    case 'tool.failed':
      return {
        type: 'tool',
        name: text(payload.tool_name) || 'tool',
        status: serverSentEvent.event.slice(5) as 'started' | 'completed' | 'failed',
        preview: text(payload.preview) || null,
      };
    case 'assistant.commentary':
      return payload.already_streamed ? null : { type: 'note', text: text(payload.text) };
    case 'assistant.completed':
      return { type: 'completed', content: text(payload.content) };
    case 'run.failed':
    case 'error':
      return {
        type: 'failed',
        message: text(payload.message) || text(payload.error) || 'The run failed',
      };
    case 'run.cancelled':
      return { type: 'failed', message: 'Stopped' };
    case 'done':
      return { type: 'done' };
    default:
      return null;
  }
}

function parsePayload(data: string): Record<string, unknown> {
  try {
    const payload: unknown = JSON.parse(data);

    return payload && typeof payload === 'object' ? (payload as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

function text(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

/**
 * Turns a Hermes transcript into the conversation a person reads: the user's and assistant's
 * written messages only. An assistant turn that only called tools has no text of its own, so its
 * tool names are carried onto the next message the assistant writes.
 */
export function conversationMessages(transcript: HermesMessage[]): Message[] {
  const messages: Message[] = [];
  let toolsSinceLastReply: ToolUse[] = [];
  let thinkingSinceLastReply: string[] = [];

  for (const row of transcript) {
    if (row.role !== 'user' && row.role !== 'assistant') {
      continue;
    }

    const written =
      row.role === 'user' ? userMessage(row) : { content: messageText(row.content), images: 0 };
    const { content } = written;

    if (row.role === 'assistant') {
      toolsSinceLastReply.push(...toolUses(row));

      if (row.reasoning?.trim()) {
        thinkingSinceLastReply.push(row.reasoning.trim());
      }
    }

    if (!content.trim()) {
      continue;
    }

    messages.push({
      id: String(row.id),
      role: row.role,
      content,
      sentAt: isoTime(row.timestamp),
      tools: row.role === 'assistant' ? toolsSinceLastReply : [],
      thinking: row.role === 'assistant' ? thinkingSinceLastReply.join('\n\n') || null : null,
      images: written.images,
    });

    if (row.role === 'assistant') {
      toolsSinceLastReply = [];
      thinkingSinceLastReply = [];
    }
  }

  return messages;
}

function messageText(content: HermesMessage['content']): string {
  if (typeof content === 'string') {
    return content;
  }

  return (content ?? []).map((part) => part.text ?? '').join('');
}

/**
 * A user's message as they wrote it. Hermes keeps an attached image as a line naming where it
 * saved the file, with a caption line after it, and wraps a note added mid-reply in markers; the
 * message is shown without either, and the images are counted.
 */
export function userMessage(row: HermesMessage): { content: string; images: number } {
  const storedText = messageText(row.content);
  const attachedImages = storedText.match(ATTACHED_IMAGE_PATTERN) ?? [];
  const steerNote = STEER_NOTE_PATTERN.exec(storedText);

  return {
    content: (steerNote?.[1] ?? storedText.replace(ATTACHED_IMAGE_PATTERN, '')).trim(),
    images: attachedImages.length + imageCount(row.content),
  };
}

function imageCount(content: HermesMessage['content']): number {
  return Array.isArray(content) ? content.filter((part) => part.type === 'image_url').length : 0;
}

function toolUses(row: HermesMessage): ToolUse[] {
  return (row.tool_calls ?? []).flatMap((toolCall) =>
    toolCall.function?.name
      ? { name: toolCall.function.name, detail: toolDetail(toolCall.function.arguments) }
      : [],
  );
}

/**
 * One line saying what a tool was asked, from its JSON arguments: the first of the telling
 * arguments (a query, a URL, a command) that is present, cut to a line.
 */
export function toolDetail(argumentsJson: string | undefined): string | null {
  const toolArguments = parsePayload(argumentsJson ?? '');
  const tellingArgument = TOOL_DETAIL_ARGUMENTS.find(
    (name) => typeof toolArguments[name] === 'string' && toolArguments[name],
  );

  if (!tellingArgument) {
    return null;
  }

  const detail = String(toolArguments[tellingArgument]).replace(/\s+/g, ' ').trim();

  return detail.length > TOOL_DETAIL_LENGTH
    ? `${detail.slice(0, TOOL_DETAIL_LENGTH - 1)}…`
    : detail;
}

/** A message for Hermes: plain text, or text and images as OpenAI content parts. */
export function messageContent(message: string, images: string[] = []): unknown {
  if (images.length === 0) {
    return message;
  }

  return [
    { type: 'text', text: message },
    ...images.map((image) => ({ type: 'image_url', image_url: { url: image } })),
  ];
}

/** Hermes stores times as epoch seconds. */
export function isoTime(epochSeconds: number | null | undefined): string | null {
  return epochSeconds ? new Date(epochSeconds * 1000).toISOString() : null;
}
