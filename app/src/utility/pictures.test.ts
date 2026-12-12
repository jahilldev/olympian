import { describe, expect, it } from 'vitest';
import { pictureFolder, pictureSource } from './pictures';

describe('a picture in Markdown', () => {
  it('comes from the web by its address', () => {
    expect(pictureSource('https://example.com/a.jpg', null)).toEqual({
      kind: 'web',
      url: 'https://example.com/a.jpg',
    });
  });

  it("comes from the workspace by its path from the document's folder", () => {
    expect(pictureSource('../images/a.webp', 'projects/reading/theories/moon.md')).toEqual({
      kind: 'file',
      path: 'projects/reading/images/a.webp',
    });
    expect(pictureSource('images/a.webp', 'projects/reading/moon.md')).toEqual({
      kind: 'file',
      path: 'projects/reading/images/a.webp',
    });
  });

  it('is shown as it is when it is data, on this app, or a path in no document', () => {
    expect(pictureSource('data:image/png;base64,AAA', 'notes.md')).toBeNull();
    expect(pictureSource('/api/chat/x.png', 'notes.md')).toBeNull();
    expect(pictureSource('images/a.webp', null)).toBeNull();
  });
});

describe('where pictures are kept', () => {
  it("is a path's project folder, or the workspace's root", () => {
    expect(pictureFolder('projects/reading/theories/moon.md')).toBe('projects/reading');
    expect(pictureFolder('notes.md')).toBe('');
  });
});
