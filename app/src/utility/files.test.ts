import { describe, expect, it } from 'vitest';
import {
  browseAddress,
  codeLanguage,
  fileSize,
  lineNumbers,
  linkedAddress,
  linkedTarget,
  parentPath,
  pathCrumbs,
  previewKind,
  sharedOpening,
  tableRows,
} from './files';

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

describe('a browser that starts below the workspace', () => {
  const place = { pagePath: '/project/kitchen/files', rootPath: 'projects/kitchen' };

  it('names only the folders below its root', () => {
    expect(pathCrumbs('projects/kitchen/plans/old', 'projects/kitchen')).toEqual([
      { name: 'plans', path: 'projects/kitchen/plans' },
      { name: 'old', path: 'projects/kitchen/plans/old' },
    ]);
    expect(pathCrumbs('projects/kitchen', 'projects/kitchen')).toEqual([]);
  });

  it('addresses its root as the page, and folders and files by their path', () => {
    expect(browseAddress(place, { folder: 'projects/kitchen' })).toBe('/project/kitchen/files');
    expect(browseAddress(place, { folder: 'projects/kitchen/plans' })).toBe(
      '/project/kitchen/files?path=projects%2Fkitchen%2Fplans',
    );
    expect(browseAddress(place, { file: 'projects/kitchen/cost.csv' })).toBe(
      '/project/kitchen/files?file=projects%2Fkitchen%2Fcost.csv',
    );
    expect(browseAddress({ pagePath: '/files', rootPath: '' }, { folder: '' })).toBe('/files');
  });
});

describe("a document's links", () => {
  const document = 'projects/reading/index.md';
  const place = { pagePath: '/project/reading/files', rootPath: 'projects/reading' };

  it('reads a path from the workspace root when it starts with the document’s top folder', () => {
    expect(linkedTarget(document, 'projects/reading/theories/01-cats.md')).toEqual({
      file: 'projects/reading/theories/01-cats.md',
    });
    expect(linkedTarget(document, 'projects/reading/theories/')).toEqual({
      folder: 'projects/reading/theories',
    });
  });

  it('reads any other path from the document’s folder', () => {
    expect(linkedTarget(document, 'theories/01-cats.md')).toEqual({
      file: 'projects/reading/theories/01-cats.md',
    });
    expect(linkedTarget(document, './NOTES.md#sources')).toEqual({
      file: 'projects/reading/NOTES.md',
    });
    expect(linkedTarget(document, '../other/My%20notes.md')).toEqual({
      file: 'projects/other/My notes.md',
    });
    expect(linkedTarget('notes.md', 'week.md')).toEqual({ file: 'week.md' });
  });

  it('leaves links out of the workspace, and above it, to open as web pages', () => {
    for (const href of [
      'https://en.wikipedia.org/x',
      'mailto:a@b.c',
      '/files',
      '#top',
      '//cdn.x/y',
      '',
    ]) {
      expect(linkedTarget(document, href)).toBeNull();
    }

    expect(linkedTarget(document, '../../../etc/passwd')).toBeNull();
  });

  it('opens a file in the same browser, or on the Files page when it lies outside the project', () => {
    expect(linkedAddress(place, document, 'theories/01-cats.md')).toBe(
      '/project/reading/files?file=projects%2Freading%2Ftheories%2F01-cats.md',
    );
    expect(linkedAddress(place, document, '../other/a.md')).toBe(
      '/files?file=projects%2Fother%2Fa.md',
    );
    expect(linkedAddress(place, document, 'https://example.com')).toBeNull();
  });
});

describe('what a file is shown as', () => {
  it('shows tables, documents and scripts as what they are', () => {
    expect(previewKind('cost.csv')).toBe('table');
    expect(previewKind('paper.PDF')).toBe('pdf');
    expect(previewKind('fetch.py')).toBe('text');
    expect(previewKind('archive.zip')).toBe('none');
  });

  it('colours a script as its language and leaves plain text alone', () => {
    expect(codeLanguage('fetch.py')).toBe('python');
    expect(codeLanguage('config.toml')).toBe('ini');
    expect(codeLanguage('notes.txt')).toBeNull();
  });

  it('numbers each line once, whether or not the file ends with a line break', () => {
    expect(lineNumbers('a\nb\nc')).toBe('1\n2\n3');
    expect(lineNumbers('a\nb\n')).toBe('1\n2');
    expect(lineNumbers('')).toBe('1');
  });
});

describe('tableRows', () => {
  it('splits rows and cells', () => {
    expect(tableRows('item,cost\r\nworktop,900\n', ',')).toEqual([
      ['item', 'cost'],
      ['worktop', '900'],
    ]);
    expect(tableRows('a\tb', '\t')).toEqual([['a', 'b']]);
  });

  it('keeps a quoted cell whole: its commas, its line breaks and its quotes', () => {
    expect(tableRows('note,cost\n"oak, oiled\nand ""sealed""",900', ',')).toEqual([
      ['note', 'cost'],
      ['oak, oiled\nand "sealed"', '900'],
    ]);
  });

  it('reads an empty file as no rows', () => {
    expect(tableRows('', ',')).toEqual([]);
  });
});
