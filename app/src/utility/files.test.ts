import { describe, expect, it } from 'vitest';
import { fileSize, parentPath, pathCrumbs, previewKind, sharedOpening } from './files';

describe('fileSize', () => {
  it('reads as the largest unit that keeps the figure short', () => {
    expect(fileSize(0)).toBe('0 B');
    expect(fileSize(512)).toBe('512 B');
    expect(fileSize(20_480)).toBe('20 KB');
    expect(fileSize(1_572_864)).toBe('1.5 MB');
  });
});

describe('paths', () => {
  it('names each folder on the way with the path that opens it', () => {
    expect(pathCrumbs('reports/2026')).toEqual([
      { name: 'reports', path: 'reports' },
      { name: '2026', path: 'reports/2026' },
    ]);
    expect(pathCrumbs('')).toEqual([]);
  });

  it('finds the folder a path sits in', () => {
    expect(parentPath('reports/2026/week.md')).toBe('reports/2026');
    expect(parentPath('week.md')).toBe('');
  });
});

describe('previewKind', () => {
  it('chooses by extension and leaves the unknown to a download', () => {
    expect(previewKind('Week.MD')).toBe('markdown');
    expect(previewKind('rename.py')).toBe('text');
    expect(previewKind('chart.png')).toBe('image');
    expect(previewKind('archive.zip')).toBe('none');
    expect(previewKind('Makefile')).toBe('none');
  });
});

describe('sharedOpening', () => {
  it('reads the text and every file from the address', () => {
    expect(sharedOpening('?text=Read%20this&file=uploads%2Fa.pdf&file=uploads%2Fb.png')).toEqual({
      text: 'Read this',
      files: ['uploads/a.pdf', 'uploads/b.png'],
    });
  });

  it('is nothing for an ordinary address', () => {
    expect(sharedOpening('')).toBeNull();
    expect(sharedOpening('?text=')).toBeNull();
  });
});
