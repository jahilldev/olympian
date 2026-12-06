import { describe, expect, it } from 'vitest';
import type { Message } from '../model';
import { contextLevel, contextSummary, contextUse } from './context';

function reply(contextTokens: number | null): Message {
  return {
    id: '1',
    role: 'assistant',
    content: 'Done',
    sentAt: null,
    tools: [],
    thinking: null,
    images: 0,
    files: [],
    stats: {
      tokensPerSecond: 50,
      outputTokens: 10,
      inputTokens: 100,
      seconds: 3,
      contextTokens,
      cost: null,
    },
  };
}

const idleChat = { limitTokens: 100_000, compacting: false, running: false };

describe('contextUse', () => {
  it('takes the figure of the latest reply that was measured', () => {
    expect(contextUse([reply(40_000), reply(62_000), reply(null)], idleChat)).toMatchObject({
      usedTokens: 62_000,
      share: 0.62,
      compactable: true,
    });
  });

  it('has no share before anything was measured, and nothing to shorten in an empty chat', () => {
    expect(contextUse([], idleChat)).toMatchObject({ share: null, compactable: false });
  });

  it('cannot be made shorter while a reply is being written', () => {
    expect(contextUse([reply(1)], { ...idleChat, running: true })?.compactable).toBe(false);
  });

  it('is unknown without the size of the model context', () => {
    expect(contextUse([reply(1)], { ...idleChat, limitTokens: null })).toBeNull();
  });
});

describe('contextLevel', () => {
  it('goes from roomy to filling to full', () => {
    expect(contextLevel(0.2)).toBe('roomy');
    expect(contextLevel(0.6)).toBe('filling');
    expect(contextLevel(0.9)).toBe('full');
  });
});

describe('contextSummary', () => {
  it('says how full the context is', () => {
    expect(contextSummary(contextUse([reply(62_000)], idleChat)!)).toBe(
      'Context 62% full · 62K of 100K tokens',
    );
  });
});
