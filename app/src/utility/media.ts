import { type GalleryLayout, VIDEO_FILE_PATTERN } from '../model';

/** A video an address leads to, as the page plays it. */
export type VideoSource =
  { kind: 'file'; src: string } | { kind: 'player'; player: string; poster: string | null };

/**
 * The video an address leads to: a video file, or a YouTube or Vimeo page, whose player is loaded
 * only when it is played. YouTube is played from its no-cookie address. Null for anything else.
 */
export function videoSource(href: string): VideoSource | null {
  const address = parsedAddress(href);

  if (!address) {
    return null;
  }

  if (VIDEO_FILE_PATTERN.test(address.pathname)) {
    return { kind: 'file', src: href };
  }

  const youtubeId = youtubeVideoId(address);

  if (youtubeId) {
    const start = Number.parseInt(address.searchParams.get('t') ?? '', 10);

    return {
      kind: 'player',
      player: `https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=1${
        start > 0 ? `&start=${start}` : ''
      }`,
      poster: `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`,
    };
  }

  const vimeoId = /^(?:www\.)?vimeo\.com$/.test(address.hostname)
    ? /^\/(\d+)\/?$/.exec(address.pathname)?.[1]
    : undefined;

  return vimeoId
    ? {
        kind: 'player',
        player: `https://player.vimeo.com/video/${vimeoId}?autoplay=1`,
        poster: null,
      }
    : null;
}

function youtubeVideoId(address: URL): string | null {
  const host = address.hostname.replace(/^(?:www|m)\./, '');
  let candidateId: string | null = null;

  if (host === 'youtu.be') {
    candidateId = address.pathname.slice(1);
  } else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    candidateId =
      address.pathname === '/watch'
        ? address.searchParams.get('v')
        : (/^\/(?:embed|shorts|live)\/([^/]+)/.exec(address.pathname)?.[1] ?? null);
  }

  return candidateId && /^[\w-]{6,20}$/.test(candidateId) ? candidateId : null;
}

function parsedAddress(href: string): URL | null {
  try {
    const address = new URL(href, 'https://olympian.invalid');

    return ['http:', 'https:'].includes(address.protocol) ? address : null;
  } catch {
    return null;
  }
}

/**
 * The blocks of Markdown with each run of picture paragraphs, one after another, joined into one
 * block: they are drawn as one gallery, which a block drawn on its own could not join.
 */
export function joinedPictureRuns(blocks: { raw: string; pictures: boolean }[]): string[] {
  const joinedBlocks: string[] = [];

  blocks.forEach((block, index) => {
    if (block.pictures && blocks[index - 1]?.pictures) {
      joinedBlocks[joinedBlocks.length - 1] += block.raw;
    } else {
      joinedBlocks.push(block.raw);
    }
  });

  return joinedBlocks;
}

/** How a gallery of this many pictures is laid out. */
export function galleryLayout(pictureCount: number): GalleryLayout {
  if (pictureCount <= 1) {
    return 'one';
  }

  if (pictureCount === 2) {
    return 'two';
  }

  if (pictureCount === 3) {
    return 'three';
  }

  return pictureCount === 4 ? 'four' : 'many';
}
