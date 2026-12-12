import { describe, expect, it } from 'vitest';
import { galleryLayout, joinedPictureRuns, videoSource } from './media';

describe('the video an address leads to', () => {
  it('is a video file, by its extension', () => {
    expect(videoSource('https://example.com/clips/launch.MP4?x=1')).toEqual({
      kind: 'file',
      src: 'https://example.com/clips/launch.MP4?x=1',
    });
    expect(videoSource('images/walkthrough.webm')).toEqual({
      kind: 'file',
      src: 'images/walkthrough.webm',
    });
  });

  it('is a YouTube video in any of its addresses, played without cookies', () => {
    const player = {
      kind: 'player',
      player: 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1',
      poster: 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg',
    };

    expect(videoSource('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toEqual(player);
    expect(videoSource('https://youtu.be/dQw4w9WgXcQ')).toEqual(player);
    expect(videoSource('https://m.youtube.com/shorts/dQw4w9WgXcQ')).toEqual(player);
  });

  it('starts a YouTube video where its address says', () => {
    expect(videoSource('https://youtu.be/dQw4w9WgXcQ?t=42')).toMatchObject({
      player: 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1&start=42',
    });
  });

  it('is a Vimeo video, with no picture before it plays', () => {
    expect(videoSource('https://vimeo.com/76979871')).toEqual({
      kind: 'player',
      player: 'https://player.vimeo.com/video/76979871?autoplay=1',
      poster: null,
    });
  });

  it('is none for a page, a channel or a picture', () => {
    expect(videoSource('https://www.youtube.com/@channel')).toBeNull();
    expect(videoSource('https://vimeo.com/channels/staffpicks')).toBeNull();
    expect(videoSource('https://example.com/photo.jpg')).toBeNull();
    expect(videoSource('javascript:alert(1)')).toBeNull();
  });
});

describe('the blocks of Markdown', () => {
  it('join each run of picture paragraphs into one block', () => {
    expect(
      joinedPictureRuns([
        { raw: 'Intro\n\n', pictures: false },
        { raw: '![a](a.jpg)\n\n', pictures: true },
        { raw: '![b](b.jpg)\n\n', pictures: true },
        { raw: 'Between\n\n', pictures: false },
        { raw: '![c](c.jpg)', pictures: true },
      ]),
    ).toEqual(['Intro\n\n', '![a](a.jpg)\n\n![b](b.jpg)\n\n', 'Between\n\n', '![c](c.jpg)']);
  });
});

describe('a gallery', () => {
  it('lays out up to four pictures each their own way, and more as four', () => {
    expect([1, 2, 3, 4, 5, 12].map(galleryLayout)).toEqual([
      'one',
      'two',
      'three',
      'four',
      'many',
      'many',
    ]);
  });
});
