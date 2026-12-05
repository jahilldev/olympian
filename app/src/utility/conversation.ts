import type { Message, Turn, WorkEntry } from '../model';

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
