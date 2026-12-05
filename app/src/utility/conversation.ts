import type { Message } from '../model';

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
