import { describe, expect, it } from 'vitest';
import type { Message } from '../model';
import {
  conversationTurns,
  isStored,
  replyParts,
  replyStatsLine,
  retryTarget,
  storedReplyDraft,
} from './conversation';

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
    stats: null,
    notice: null,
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

describe('conversationTurns', () => {
  it('folds the messages written to one question into one reply, its work in order', () => {
    const turns = conversationTurns([
      message({ id: '1', role: 'user', content: 'Weather?' }),
      message({ id: '2', role: 'assistant', content: 'Let me check.', thinking: 'Today.' }),
      message({
        id: '4',
        role: 'assistant',
        content: 'Rain until noon.',
        tools: [{ name: 'web_search', detail: 'leeds' }],
        files: ['reports/rain.md'],
      }),
      message({ id: '5', role: 'user', content: 'Thanks' }),
    ]);

    expect(turns.map((turn) => turn.kind)).toEqual(['user', 'reply', 'user']);
    expect(turns[1]).toMatchObject({
      answer: { id: '4' },
      work: [
        { kind: 'thinking', text: 'Today.' },
        { kind: 'text', text: 'Let me check.' },
        { kind: 'tool', name: 'web_search', status: 'completed', detail: 'leeds' },
      ],
      files: ['reports/rain.md'],
      messageIds: ['2', '4'],
    });
  });

  it('leaves a reply of one message with no work', () => {
    const [reply] = conversationTurns([message({ id: '2', role: 'assistant', content: 'Hi.' })]);

    expect(reply).toMatchObject({ kind: 'reply', work: [], messageIds: ['2'] });
  });
});

describe('replyStatsLine', () => {
  it('says how fast, how much and how long, and leaves out a speed nobody measured', () => {
    const stats = {
      tokensPerSecond: 51.3,
      outputTokens: 1610,
      inputTokens: 61325,
      contextTokens: null,
      cost: null,
      seconds: 95,
    };

    expect(replyStatsLine(stats)).toBe('51 tokens/s · 1,610 tokens · 1m 35s');
    expect(replyStatsLine({ ...stats, tokensPerSecond: null, seconds: 8 })).toBe(
      '1,610 tokens · 8s',
    );
    expect(replyStatsLine({ ...stats, seconds: 4020 })).toContain('1h 7m');
    expect(replyStatsLine({ ...stats, tokensPerSecond: null, cost: 0.0124 })).toBe(
      '1,610 tokens · 1m 35s · about $0.012',
    );
  });
});

describe('replyParts', () => {
  const files = ['red_pandas/one.jpg', 'reports/week.pdf'];

  it('leaves an answer that attaches nothing as its words', () => {
    expect(replyParts('Rain until noon.', [])).toEqual([
      { kind: 'text', text: 'Rain until noon.' },
    ]);
  });

  it('draws a saved picture where its line was', () => {
    expect(
      replyParts('Here it is:\n\nMEDIA:/workspace/red_pandas/one.jpg\nOn a log.', files),
    ).toEqual([
      { kind: 'text', text: 'Here it is:' },
      { kind: 'image', path: 'red_pandas/one.jpg' },
      { kind: 'text', text: 'On a log.' },
    ]);
  });

  it('drops the line of a file that is not a picture, or is no longer there', () => {
    expect(
      replyParts('Done.\nMEDIA:/workspace/reports/week.pdf\nMEDIA:/workspace/gone.png', files),
    ).toEqual([{ kind: 'text', text: 'Done.' }]);
  });
});

describe('storedReplyDraft', () => {
  const tool = (name: string) => ({ name, detail: null });

  it("lays out a run's stored messages in the order they happened, its latest words last", () => {
    const turns = conversationTurns([
      message({ id: '20', role: 'user', content: 'Write the digest' }),
      message({
        id: '21',
        role: 'assistant',
        content: 'Reading the inbox',
        tools: [tool('skill_view')],
      }),
      message({ id: '22', role: 'assistant', content: 'Sorting it', tools: [tool('terminal')] }),
    ]);

    expect(storedReplyDraft(turns).entries).toEqual([
      { kind: 'tool', name: 'skill_view', status: 'completed', detail: null },
      { kind: 'text', text: 'Reading the inbox' },
      { kind: 'tool', name: 'terminal', status: 'completed', detail: null },
      { kind: 'text', text: 'Sorting it' },
    ]);
  });

  it('is empty while the run has stored nothing after its prompt', () => {
    expect(
      storedReplyDraft(conversationTurns([message({ id: '20', role: 'user', content: 'Go' })]))
        .entries,
    ).toEqual([]);
  });
});
