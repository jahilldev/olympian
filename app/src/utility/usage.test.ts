import { describe, expect, it } from 'vitest';
import type { Session } from '../model';
import { heaviestSessions, usageByDay } from './usage';

function session(overrides: Partial<Session>): Session {
  return {
    id: 'api_1',
    title: null,
    preview: null,
    lastActiveAt: null,
    running: false,
    helpers: [],
    compacting: false,
    pinned: false,
    approvesUnasked: false,
    estimatedContextTokens: null,
    projectId: null,
    tokens: 0,
    ...overrides,
  };
}

describe('usageByDay', () => {
  const now = new Date(2026, 11, 5, 18, 0);

  it('gives every day in the window a figure, oldest first, adding chats active the same day', () => {
    const usage = usageByDay(
      [
        session({ lastActiveAt: new Date(2026, 11, 5, 9).toISOString(), tokens: 1000 }),
        session({ lastActiveAt: new Date(2026, 11, 5, 17).toISOString(), tokens: 500 }),
        session({ lastActiveAt: new Date(2026, 11, 3, 12).toISOString(), tokens: 200 }),
        session({ lastActiveAt: new Date(2026, 10, 1, 12).toISOString(), tokens: 9999 }),
      ],
      3,
      now,
    );

    expect(usage).toEqual([
      { day: '2026-12-03', tokens: 200 },
      { day: '2026-12-04', tokens: 0 },
      { day: '2026-12-05', tokens: 1500 },
    ]);
  });
});

describe('heaviestSessions', () => {
  it('orders by tokens and leaves out chats that used none', () => {
    const heaviest = heaviestSessions(
      [
        session({ id: 'a', tokens: 5 }),
        session({ id: 'b', tokens: 0 }),
        session({ id: 'c', tokens: 50 }),
      ],
      5,
    );

    expect(heaviest.map(({ id }) => id)).toEqual(['c', 'a']);
  });
});
