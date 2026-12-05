import { describe, expect, it } from 'vitest';
import { memoryEntries, memoryFileText, memoryStore } from './memory.utility.js';

describe('memory files', () => {
  it('reads entries apart at the separator and writes them back the same', () => {
    const fileText = 'Lives in Somerset\n§\nPrefers short answers';

    expect(memoryEntries(fileText)).toEqual(['Lives in Somerset', 'Prefers short answers']);
    expect(memoryFileText(memoryEntries(fileText))).toBe(fileText);
  });

  it('reads an empty file as no entries', () => {
    expect(memoryStore('', 2200)).toEqual({ entries: [], used: 0, limit: 2200 });
  });

  it('counts the separators in what is used, as Hermes does', () => {
    expect(memoryStore('ab\n§\ncd', 100).used).toBe(7);
  });
});
