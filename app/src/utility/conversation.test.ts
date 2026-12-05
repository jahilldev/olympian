import { describe, expect, it } from 'vitest';
import type { Message } from '../model';
import { isStored, retryTarget } from './conversation';

function message(overrides: Partial<Message>): Message {
  return {
    id: '1',
    role: 'user',
    content: '',
    sentAt: null,
    tools: [],
    thinking: null,
    images: 0,
    files: [],
    ...overrides,
  };
}

const conversation = [
  message({ id: '10', role: 'user', content: 'first' }),
  message({ id: '11', role: 'assistant', content: 'reply one' }),
  message({ id: '14', role: 'user', content: 'second' }),
  message({ id: '15', role: 'assistant', content: 'reply two' }),
];

describe('retryTarget', () => {
  it('goes back to the message that asked for a reply', () => {
    expect(retryTarget(conversation, conversation[3])?.id).toBe('14');
    expect(retryTarget(conversation, conversation[1])?.id).toBe('10');
  });

  it('is the message itself when the user wrote it', () => {
    expect(retryTarget(conversation, conversation[2])?.id).toBe('14');
  });

  it('is nothing for a message Hermes has not stored yet', () => {
    const pending = [message({ id: 'pending-1' }), message({ id: '2', role: 'assistant' })];

    expect(retryTarget(pending, pending[1])).toBeNull();
  });
});

describe('isStored', () => {
  it('tells a stored message from one just sent', () => {
    expect(isStored(message({ id: '42' }))).toBe(true);
    expect(isStored(message({ id: 'pending-42' }))).toBe(false);
  });
});
