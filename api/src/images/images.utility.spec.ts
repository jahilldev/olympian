import { describe, expect, it } from 'vitest';
import {
  isPrivateAddress,
  keptImagePath,
  linkedImagePath,
  markdownWebImages,
  projectFolderOf,
  withKeptImages,
} from './images.utility.js';

describe('a kept picture', () => {
  it('is named for its address, in the images folder of where it is kept', () => {
    const path = keptImagePath('projects/reading', 'https://example.com/a.jpg');

    expect(path).toMatch(/^projects\/reading\/images\/[0-9a-f]{24}\.webp$/);
    expect(keptImagePath('projects/reading', 'https://example.com/a.jpg')).toBe(path);
    expect(keptImagePath('', 'https://example.com/a.jpg')).toMatch(/^images\//);
  });

  it('is linked from a document by its path from the document', () => {
    expect(
      linkedImagePath('projects/reading/theories/moon.md', 'projects/reading/images/a.webp'),
    ).toBe('../images/a.webp');
    expect(linkedImagePath('projects/reading/notes.md', 'projects/reading/images/a.webp')).toBe(
      'images/a.webp',
    );
  });
});

describe('a workspace path', () => {
  it('is in the project folder it starts with, or in none', () => {
    expect(projectFolderOf('projects/reading/theories/moon.md')).toBe('projects/reading');
    expect(projectFolderOf('projects/reading')).toBe('projects/reading');
    expect(projectFolderOf('uploads/a.png')).toBeNull();
    expect(projectFolderOf('projects')).toBeNull();
  });
});

describe('an address a picture would be fetched from', () => {
  it('is private on this machine, its networks and the tailnet', () => {
    for (const address of [
      '127.0.0.1',
      '10.1.2.3',
      '192.168.1.5',
      '172.20.0.1',
      '100.101.102.103',
      '169.254.169.254',
      '::1',
      'fd7a:115c:a1e0::1',
      '::ffff:127.0.0.1',
      'not-an-ip',
    ]) {
      expect(isPrivateAddress(address), address).toBe(true);
    }
  });

  it('is public on the web', () => {
    expect(isPrivateAddress('93.184.215.14')).toBe(false);
    expect(isPrivateAddress('2606:4700::6810:84e5')).toBe(false);
  });
});

describe("a Markdown file's pictures", () => {
  const markdown = [
    '![Moon](https://example.com/moon.jpg "The moon")',
    'Text with ![again](https://example.com/moon.jpg) and ![sun](http://example.com/sun.png).',
    '![kept](images/old.webp) [a link](https://example.com/page)',
  ].join('\n');

  it('are the web addresses it shows, each once', () => {
    expect(markdownWebImages(markdown)).toEqual([
      'https://example.com/moon.jpg',
      'http://example.com/sun.png',
    ]);
  });

  it('point at their kept copies, a picture with none keeping its address', () => {
    expect(withKeptImages(markdown, { 'https://example.com/moon.jpg': 'images/m.webp' })).toBe(
      [
        '![Moon](images/m.webp "The moon")',
        'Text with ![again](images/m.webp) and ![sun](http://example.com/sun.png).',
        '![kept](images/old.webp) [a link](https://example.com/page)',
      ].join('\n'),
    );
  });
});
