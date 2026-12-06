import { describe, expect, it } from 'vitest';
import type { Session } from '../model';
import { compactCount, visibleSessions } from './sessions';

function session(overrides: Partial<Session>): Session {
  return {
    id: 'api_1',
    title: null,
    preview: null,
    lastActiveAt: null,
    running: false,
    pinned: false,
    projectId: null,
    tokens: 0,
    ...overrides,
  };
}

describe('visibleSessions', () => {
  const sessions = [
    session({ id: 'a', title: 'Leeds weather' }),
    session({ id: 'b', preview: 'Rename my photos', pinned: true }),
    session({ id: 'c', title: 'Dinner in Leeds' }),
  ];

  it('puts pinned sessions first and keeps the rest in order', () => {
    expect(visibleSessions(sessions, '').map(({ id }) => id)).toEqual(['b', 'a', 'c']);
  });

  it('searches titles and first messages, whatever the case', () => {
    expect(visibleSessions(sessions, 'leeds').map(({ id }) => id)).toEqual(['a', 'c']);
    expect(visibleSessions(sessions, 'PHOTOS').map(({ id }) => id)).toEqual(['b']);
  });
});

describe('compactCount', () => {
  it('keeps small counts whole and shortens large ones', () => {
    expect(compactCount(950)).toBe('950');
    expect(compactCount(15_300)).toBe('15.3K');
  });
});
