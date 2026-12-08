import { costLine } from './model';
import {
  EMPTY_DRAFT,
  MEDIA_LINE_PATTERN,
  type Draft,
  type Message,
  type ReplyPart,
  type ReplyStats,
  type Turn,
  type WorkEntry,
} from '../model';
import { isImagePath } from './files';

/**
 * The user message a retry goes back to: the message itself when the user wrote it, else the
 * nearest one before the reply. Null when there is none, or it is not stored yet.
 */
export function retryTarget(messages: Message[], message: Message): Message | null {
  const position = messages.findIndex((candidate) => candidate.id === message.id);
  const asked = messages.slice(0, position + 1).findLast((candidate) => candidate.role === 'user');

  return asked && isStored(asked) ? asked : null;
}

/** Whether Hermes has stored the message, which gives it the numeric id a rewind is addressed by. */
export function isStored(message: Message): boolean {
  return /^\d+$/.test(message.id);
}

/** What went into one stored message before its text: what it thought, then the tools it used. */
function workBefore(message: Message): WorkEntry[] {
  return [
    ...(message.thinking ? [{ kind: 'thinking' as const, text: message.thinking }] : []),
    ...message.tools.map((tool) => ({
      kind: 'tool' as const,
      name: tool.name,
      status: 'completed' as const,
      detail: tool.detail,
    })),
  ];
}

/**
 * Messages as turns. The assistant often writes several messages to one question, a line before
 * each round of tools and then the answer; they are one reply, whose last message is the answer
 * and whose earlier ones are work, each after the tools that came before it.
 */
export function conversationTurns(messages: Message[]): Turn[] {
  const turns: Turn[] = [];

  for (const message of messages) {
    const lastTurn = turns.at(-1);

    if (message.role === 'user') {
      turns.push({ kind: 'user', message });
    } else if (lastTurn?.kind === 'reply') {
      turns[turns.length - 1] = {
        kind: 'reply',
        answer: message,
        work: [
          ...lastTurn.work,
          { kind: 'text', text: lastTurn.answer.content },
          ...workBefore(message),
        ],
        files: [...new Set([...lastTurn.files, ...message.files])],
        messageIds: [...lastTurn.messageIds, message.id],
      };
    } else {
      turns.push({
        kind: 'reply',
        answer: message,
        work: workBefore(message),
        files: message.files,
        messageIds: [message.id],
      });
    }
  }

  return turns;
}

/**
 * The turns to show while a reply is being written. Hermes stores each message of the reply as
 * it finishes, and the run is replayed from its first event, so the stored part of that reply
 * is left out: shown as well, a reload half way through would draw the same words twice.
 */
export function turnsBeforeRun(turns: Turn[]): Turn[] {
  return turns.at(-1)?.kind === 'reply' ? turns.slice(0, -1) : turns;
}

/**
 * The reply a scheduled run is writing, from what it has stored so far, drawn as the live view
 * draws a reply: everything in the order it happened, its latest words last and nothing folded
 * away. Empty while the run has stored nothing after its prompt.
 */
export function storedReplyDraft(turns: Turn[]): Draft {
  const lastTurn = turns.at(-1);

  if (lastTurn?.kind !== 'reply') {
    return EMPTY_DRAFT;
  }

  const answer: WorkEntry[] = lastTurn.answer.content.trim()
    ? [{ kind: 'text', text: lastTurn.answer.content }]
    : [];

  return { ...EMPTY_DRAFT, entries: [...lastTurn.work, ...answer] };
}

/** 4000 → "1h 7m", 95 → "1m 35s", 8 → "8s". */
function duration(seconds: number): string {
  if (seconds >= 3600) {
    return `${Math.floor(seconds / 3600)}h ${Math.floor((seconds % 3600) / 60)}m`;
  }

  return seconds >= 60 ? `${Math.floor(seconds / 60)}m ${seconds % 60}s` : `${seconds}s`;
}

/** How a reply went, as the line beneath it: its speed when known, what it wrote, how long it took. */
/**
 * An answer split at the lines that attach a saved file. A picture among the reply's files is
 * drawn where its line was; any other attachment's line is dropped, since the file is already
 * listed under the answer.
 */
export function replyParts(content: string, files: string[]): ReplyPart[] {
  const parts: ReplyPart[] = [];
  let textLines: string[] = [];

  const closeText = () => {
    const text = textLines.join('\n').trim();

    if (text) {
      parts.push({ kind: 'text', text });
    }

    textLines = [];
  };

  for (const line of content.split('\n')) {
    const attachedPath = MEDIA_LINE_PATTERN.exec(line)?.[1];

    if (!attachedPath) {
      textLines.push(line);
      continue;
    }

    // The line names the file as the assistant sees it; the reply's files are workspace paths.
    const imagePath = files.find(
      (path) => isImagePath(path) && (attachedPath === path || attachedPath.endsWith(`/${path}`)),
    );

    if (imagePath) {
      closeText();
      parts.push({ kind: 'image', path: imagePath });
    }
  }

  closeText();

  return parts;
}

export function replyStatsLine(stats: ReplyStats): string {
  return [
    stats.tokensPerSecond ? `${Math.round(stats.tokensPerSecond)} tokens/s` : null,
    `${stats.outputTokens.toLocaleString('en')} tokens`,
    duration(stats.seconds),
    stats.cost === null ? null : `about ${costLine(stats.cost)}`,
  ]
    .filter(Boolean)
    .join(' · ');
}
