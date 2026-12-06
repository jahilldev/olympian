import { describe, expect, it } from 'vitest';
import {
  isInside,
  mentionedPaths,
  numberedFileName,
  safeFileName,
  sharedText,
  sortedEntries,
} from './files.utility.js';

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
      sessionId: null,
    });

    const names = sortedEntries([
      entry('b.txt', false),
      entry('z', true),
      entry('a.txt', false),
    ]).map((sorted) => sorted.name);

    expect(names).toEqual(['z', 'a.txt', 'b.txt']);
  });
});

describe('safeFileName', () => {
  it('keeps only the name, without folders or a leading dot', () => {
    expect(safeFileName('../../etc/passwd')).toBe('passwd');
    expect(safeFileName('C:\\Users\\me\\Q3 report.pdf')).toBe('Q3 report.pdf');
    expect(safeFileName('.bashrc')).toBe('bashrc');
  });

  it('replaces what a shell would trip on and never comes back empty', () => {
    expect(safeFileName('a;rm -rf $(x).txt')).toBe('a_rm -rf __x_.txt');
    expect(safeFileName('...')).toBe('file');
  });
});

describe('numberedFileName', () => {
  it('numbers before the extension', () => {
    expect(numberedFileName('report.pdf', 2)).toBe('report-2.pdf');
    expect(numberedFileName('notes', 3)).toBe('notes-3');
  });
});

describe('mentionedPaths', () => {
  it('finds workspace paths in prose, markdown and code, each once', () => {
    const reply =
      'Written to /workspace/reports/week.md. See `/workspace/chart.png` and (/workspace/reports/week.md).';

    expect(mentionedPaths(reply, '/workspace')).toEqual(['reports/week.md', 'chart.png']);
  });

  it('ignores paths outside the workspace', () => {
    expect(mentionedPaths('Read /etc/hosts and /workspaces/x', '/workspace')).toEqual([]);
  });
});

describe('sharedText', () => {
  it('joins what was shared and drops a link repeated as the text', () => {
    expect(
      sharedText({ title: 'A page', text: 'https://example.com', url: 'https://example.com' }),
    ).toBe('A page\nhttps://example.com');
    expect(sharedText({})).toBe('');
  });
});
