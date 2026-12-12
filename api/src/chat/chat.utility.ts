import type { ReplyStats } from '../usage/usage.model.js';
import {
  APPROVAL_CHOICES,
  APPROVAL_FALLBACK_DESCRIPTION,
  LOCATION_PRECISION,
  SELF_COMPACT_SHARE,
  SNIPPET_MATCH_PATTERN,
  type ApprovalChoice,
  type Location,
  type SearchHit,
  THINKING_TOOL_NAME,
  ATTACHED_FILE_PATTERN,
  ATTACHED_IMAGE_PATTERN,
  FILE_WRITING_TOOLS,
  type MessageImageSource,
  JOB_PREAMBLE_PATTERN,
  STEER_NOTE_PATTERN,
  TOOL_DETAIL_ARGUMENTS,
  TOOL_DETAIL_LENGTH,
  type ToolUse,
  type HermesMessage,
  HELPERS_CONTINUE_MESSAGE,
  HELPERS_FINISHED_DISPLAY_KIND,
  type Message,
  type MessageNotice,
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
 * (`message.started`) map to nothing; `run.completed` repeats `assistant.completed`, and is read
 * only for the tokens the reply took.
 */
export function runEvent(serverSentEvent: ServerSentEvent): RunEvent | null {
  const payload = parsePayload(serverSentEvent.data);

  switch (serverSentEvent.event) {
    case 'run.started':
      return { type: 'started', runId: text(payload.run_id) || null };
    case 'assistant.delta':
      return { type: 'delta', text: text(payload.delta) };
    // Sent only by a Hermes that scripts/patch-hermes.mjs has changed: reasoning as it is thought.
    case 'reasoning.delta':
      return { type: 'thinking', text: text(payload.delta) };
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
    case 'approval.request':
      return {
        type: 'approval',
        command: text(payload.command) || null,
        description: text(payload.description) || APPROVAL_FALLBACK_DESCRIPTION,
        choices: approvalChoices(payload.choices),
      };
    case 'assistant.completed':
      return { type: 'completed', content: text(payload.content) };
    case 'run.completed':
      return usageEvent(payload.usage);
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

/** The tokens a finished reply took, or nothing when Hermes did not count any. */
function usageEvent(usage: unknown): RunEvent | null {
  const counted = (usage ?? {}) as { input_tokens?: unknown; output_tokens?: unknown };
  const inputTokens = Number(counted.input_tokens) || 0;
  const outputTokens = Number(counted.output_tokens) || 0;

  return outputTokens > 0 ? { type: 'usage', inputTokens, outputTokens } : null;
}

/** The answers Hermes offers for an approval, of those this app knows; allow once or deny when it names none. */
function approvalChoices(offered: unknown): ApprovalChoice[] {
  const known = APPROVAL_CHOICES.filter(
    (choice) => Array.isArray(offered) && offered.includes(choice),
  );

  return known.length > 0 ? known : ['once', 'deny'];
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
 * written messages only. A message carries the tools used since the one before it, so reading
 * a message's tools and then its text is the order things happened in. An assistant row writes
 * before it calls its tools, so that row's own tools belong to the next message; when a stopped
 * run leaves no next message, they stay with the last one.
 */
export function conversationMessages(transcript: HermesMessage[]): Message[] {
  const messages: Message[] = [];
  let toolsSinceLastReply: ToolUse[] = [];
  let thinkingSinceLastReply: string[] = [];
  let filesSinceLastReply: string[] = [];

  for (const row of transcript) {
    if (row.role !== 'user' && row.role !== 'assistant') {
      continue;
    }

    const written =
      row.role === 'user'
        ? userMessage(row)
        : { content: messageText(row.content), images: 0, files: [] as string[] };
    const { content } = written;

    if (row.role === 'assistant' && row.reasoning?.trim()) {
      thinkingSinceLastReply.push(row.reasoning.trim());
    }

    if (!content.trim()) {
      if (row.role === 'assistant') {
        toolsSinceLastReply.push(...toolUses(row));
        filesSinceLastReply.push(...writtenFiles(row));
      }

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
      files: row.role === 'assistant' ? filesSinceLastReply : written.files,
      stats: null,
      notice: row.role === 'user' ? messageNotice(row, content) : null,
    });

    if (row.role === 'assistant') {
      toolsSinceLastReply = toolUses(row);
      thinkingSinceLastReply = [];
      filesSinceLastReply = writtenFiles(row);
    } else {
      toolsSinceLastReply = [];
      filesSinceLastReply = [];
    }
  }

  const lastMessage = messages.at(-1);

  if (lastMessage?.role === 'assistant') {
    lastMessage.tools.push(...toolsSinceLastReply);
    lastMessage.files.push(...filesSinceLastReply);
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
 * saved the file, with a caption line after it, and wraps a note added mid-reply in markers; this
 * server leaves a like line for each attached file; a scheduled job's prompt follows what Hermes
 * tells every job. The message is shown without any of them;
 * the images are counted and the files named, as the assistant sees their paths.
 */
export function userMessage(row: HermesMessage): {
  content: string;
  images: number;
  files: string[];
} {
  const storedText = messageText(row.content);
  const steerNote = STEER_NOTE_PATTERN.exec(storedText);
  const writtenText = storedText
    .replace(JOB_PREAMBLE_PATTERN, '')
    .replace(ATTACHED_IMAGE_PATTERN, '')
    .replace(ATTACHED_FILE_PATTERN, '');

  return {
    content: (steerNote?.[1] ?? writtenText).trim(),
    images: messageImages(row).length,
    files: [...storedText.matchAll(ATTACHED_FILE_PATTERN)].map((match) => match[1]),
  };
}

/** The images a stored message carries, in order: files Hermes saved, then data it kept inline. */
export function messageImages(row: HermesMessage): MessageImageSource[] {
  const savedImages = [...messageText(row.content).matchAll(ATTACHED_IMAGE_PATTERN)].map(
    (match): MessageImageSource => ({ path: match[1] }),
  );
  const contentParts = Array.isArray(row.content) ? row.content : [];
  const inlineImages = contentParts.flatMap((part): MessageImageSource[] =>
    part.type === 'image_url' && part.image_url?.url ? [{ dataUrl: part.image_url.url }] : [],
  );

  return [...savedImages, ...inlineImages];
}

/** A message for Hermes with a line for each attached file, naming it as the assistant can open it. */
export function messageWithFiles(message: string, agentPaths: string[]): string {
  return [message, ...agentPaths.map((agentPath) => `[File attached at: ${agentPath}]`)].join(
    '\n\n',
  );
}

/** The files a row's tool calls wrote, as the paths the tools were given. */
function writtenFiles(row: HermesMessage): string[] {
  return (row.tool_calls ?? []).flatMap((toolCall) => {
    const path = parsePayload(toolCall.function?.arguments ?? '').path;

    return FILE_WRITING_TOOLS.includes(toolCall.function?.name ?? '') && typeof path === 'string'
      ? [path]
      : [];
  });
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

/** A search snippet as runs of text, the words that matched marked, without Hermes' markers. */
export function snippetParts(snippet: string): SearchHit['parts'] {
  const parts: SearchHit['parts'] = [];
  let readTo = 0;

  for (const match of snippet.matchAll(SNIPPET_MATCH_PATTERN)) {
    parts.push({ text: snippet.slice(readTo, match.index), match: false });
    parts.push({ text: match[1], match: true });
    readTo = match.index + match[0].length;
  }

  parts.push({ text: snippet.slice(readTo), match: false });

  return parts.filter((part) => part.text);
}

/** One turn's instructions from everything that has some to give, or none at all. */
export function turnInstructions(parts: (string | null)[]): string | undefined {
  return parts.filter((part) => part !== null).join('\n\n') || undefined;
}

/**
 * What the model is told for a turn that is research: the method, and that the report is a file.
 * A chat in a project has that project's folder named in its own instructions, which is where
 * its report belongs.
 */
export function researchInstructions(reportDirectory: string): string {
  return [
    'This message is a research request. Take the time to do it properly:',
    '1. Break the question into the sub-questions that have to be answered, and say them in a line or two before you start.',
    '2. Search for each one separately, and open and read the best sources: do not answer from the search results alone or from memory.',
    '3. Where sources disagree, or a claim rests on one source, say so. Leave out what you could not confirm.',
    `4. Write the findings up as a Markdown report and save it as a file: in the project's folder when this chat belongs to a project, otherwise in ${reportDirectory}. Name the file for its subject. Give it a short summary first, then a section for each sub-question, then the sources as a list of links.`,
    "5. Reply with the summary and the report's full path. Keep the reply short: the detail is in the report.",
  ].join('\n');
}

/**
 * The workspace files the latest reply wrote, as the paths its tools were given: everything
 * the assistant wrote since the user last spoke.
 */
export function latestReplyFiles(messages: Message[]): string[] {
  const lastUserIndex = messages.findLastIndex((message) => message.role === 'user');

  return messages.slice(lastUserIndex + 1).flatMap((message) => message.files);
}

/** What the model is told, for one turn, about where the phone is. */
export function locationInstructions(location: Location): string {
  const latitude = location.latitude.toFixed(LOCATION_PRECISION);
  const longitude = location.longitude.toFixed(LOCATION_PRECISION);

  return `The user's phone reports that they are at latitude ${latitude}, longitude ${longitude}. Use this when what they ask depends on where they are, and do not mention the coordinates unless asked.`;
}

/**
 * Whether a chat should be made shorter now that a reply has ended: its context is known and
 * has passed the share at which the next long reply could fill it.
 */
export function isFillingContext(contextTokens: number | null, windowTokens: number): boolean {
  return contextTokens !== null && contextTokens >= windowTokens * SELF_COMPACT_SHARE;
}

/** How full the chat's latest measured reply left its context; null when none was measured. */
export function latestContextTokens(stats: Record<string, ReplyStats>): number | null {
  const latestMeasured = Object.entries(stats)
    .filter(([, replyStats]) => replyStats.contextTokens !== null)
    .sort(([firstId], [secondId]) => Number(secondId) - Number(firstId))
    .at(0);

  return latestMeasured?.[1].contextTokens ?? null;
}

/**
 * About how full a chat's context is once it has been made shorter: the last measure, less what
 * the summary took out. Null when either is not known, and never below nothing, since the
 * estimate of what was taken out is rough.
 */
export function contextAfterCompaction(
  contextTokens: number | null,
  tokensRemoved: number | null,
): number | null {
  if (contextTokens === null || tokensRemoved === null) {
    return null;
  }

  return Math.max(0, contextTokens - tokensRemoved);
}

/** What a user message no one typed is, or null for one a person wrote. */
export function messageNotice(row: HermesMessage, content: string): MessageNotice | null {
  if (row.display_kind === HELPERS_FINISHED_DISPLAY_KIND) {
    return 'helpersFinished';
  }

  return content === HELPERS_CONTINUE_MESSAGE ? 'helpersContinue' : null;
}

/** Whether a chat's newest message is its helpers' results, which nothing has answered yet. */
export function awaitsHelpersResults(messages: Message[]): boolean {
  return messages.at(-1)?.notice === 'helpersFinished';
}
