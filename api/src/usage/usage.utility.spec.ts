import { describe, expect, it } from 'vitest';
import type { ReplyStats } from './usage.model.js';
import { sessionCosts } from './usage.utility.js';

function reply(cost: number | null): ReplyStats {
  return {
    tokensPerSecond: null,
    outputTokens: 10,
    inputTokens: 10,
    contextTokens: null,
    cost,
    seconds: 1,
  };
}

describe('sessionCosts', () => {
  it('adds up what a chat was charged, and leaves out a chat that was charged nothing', () => {
    expect(
      sessionCosts({
        cloud: { a: reply(0.25), b: reply(null), c: reply(0.5) },
        local: { a: reply(null) },
      }),
    ).toEqual({ cloud: 0.75 });
  });
});
