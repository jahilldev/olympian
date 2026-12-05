import { describe, expect, it } from 'vitest';
import { isInside, sortedEntries } from './files.utility.js';

describe('isInside', () => {
  it('accepts the root and what is beneath it', () => {
    expect(isInside('/work', '/work')).toBe(true);
    expect(isInside('/work', '/work/notes/today.md')).toBe(true);
  });

  it('refuses a path above the root or beside it', () => {
    expect(isInside('/work', '/etc/passwd')).toBe(false);
    expect(isInside('/work', '/work/../etc')).toBe(false);
    expect(isInside('/work', '/workspace')).toBe(false);
  });
});

describe('sortedEntries', () => {
  it('lists directories first, then names in order', () => {
    const entry = (name: string, directory: boolean) => ({
      name,
      path: name,
      directory,
      size: 0,
      modifiedAt: '2026-12-05T09:00:00.000Z',
    });

    const names = sortedEntries([
      entry('b.txt', false),
      entry('z', true),
      entry('a.txt', false),
    ]).map((sorted) => sorted.name);

    expect(names).toEqual(['z', 'a.txt', 'b.txt']);
  });
});
