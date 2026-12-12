import DOMPurify from 'dompurify';
import { marked, type Token } from 'marked';
import { withLeadIns } from './lead-ins';
import { galleryLayout, joinedPictureRuns, type VideoSource, videoSource } from './media';

DOMPurify.addHook('afterSanitizeAttributes', (node) => {
  if (node.tagName === 'A') {
    node.setAttribute('target', '_blank');
    node.setAttribute('rel', 'noopener noreferrer');
  }

  if (node.tagName === 'IMG') {
    node.setAttribute('loading', 'lazy');
    // A picture is fetched from whoever hosts it; it is not told which page asked.
    node.setAttribute('referrerpolicy', 'no-referrer');
  }
});

/** Markdown as HTML safe to insert: the assistant's text quotes pages from the open web. */
export function safeHtml(markdown: string): string {
  return DOMPurify.sanitize(
    marked.parse(withLeadIns(markdown), { async: false, breaks: true, gfm: true }),
  );
}

/**
 * Markdown cut into its top-level blocks (a paragraph, a list, a table, a code fence), each as
 * the text it was written as. A reply being written only ever changes its last block, so the
 * blocks before it need not be drawn again.
 */
export function markdownBlocks(markdown: string): string[] {
  return joinedPictureRuns(
    marked
      .lexer(markdown, { breaks: true, gfm: true })
      .filter((token) => token.raw.trim())
      .map((token) => ({ raw: token.raw, pictures: picturesAlone(token) })),
  );
}

/** Whether a block is a paragraph of nothing but pictures. */
function picturesAlone(token: Token): boolean {
  return (
    token.type === 'paragraph' &&
    (token.tokens ?? []).some((inline) => inline.type === 'image') &&
    (token.tokens ?? []).every(
      (inline) => inline.type === 'image' || inline.type === 'br' || !inline.raw.trim(),
    )
  );
}

/**
 * Draws the videos in sanitised Markdown as videos: a picture or a link alone on its line whose
 * address is a video file, or a YouTube or Vimeo page. A player from another site is only a
 * button until it is pressed, so a page of videos loads none of them. A paragraph of pictures
 * alone is marked as a gallery, for an even grid, and a picture alone on its line is centred.
 */
export function withMedia(fragment: DocumentFragment): void {
  for (const image of fragment.querySelectorAll('img')) {
    const source = videoSource(image.getAttribute('src') ?? '');

    if (source) {
      placeVideo(image.closest('a') ?? image, videoElement(source, image.alt));
    }
  }

  for (const paragraph of fragment.querySelectorAll('p')) {
    const [onlyChild, ...otherChildren] = meaningfulChildren(paragraph);
    const source =
      onlyChild?.nodeName === 'A' && otherChildren.length === 0
        ? videoSource((onlyChild as Element).getAttribute('href') ?? '')
        : null;

    if (source) {
      placeVideo(onlyChild as Element, videoElement(source, onlyChild.textContent ?? ''));
    }
  }

  const pictureParagraphs = [...fragment.querySelectorAll('p')].filter(
    (paragraph) =>
      paragraph.querySelector('img') &&
      meaningfulChildren(paragraph).every((child) => ['IMG', 'BR'].includes(child.nodeName)),
  );

  for (const paragraph of pictureParagraphs) {
    const previous = paragraph.previousElementSibling;

    // Pictures written a paragraph each, one after another, are one gallery.
    if (previous && pictureParagraphs.includes(previous as HTMLParagraphElement)) {
      previous.append(...paragraph.querySelectorAll('img'));
      paragraph.remove();
    }
  }

  for (const paragraph of pictureParagraphs.filter((paragraph) => paragraph.parentNode)) {
    if (paragraph.querySelectorAll('img').length > 1) {
      paragraph.classList.add('gallery');
      layOutGallery(paragraph);
    } else {
      paragraph.classList.add('picture');
    }
  }
}

/**
 * Sets a gallery's layout for the pictures it shows: two side by side, three as one large and
 * two beside it, four in a square, and more as four whose last says how many more there are,
 * until it is opened. Laid out again when a picture fails to load and is taken out.
 */
export function layOutGallery(gallery: HTMLElement): void {
  const pictures = [...gallery.querySelectorAll('img')].filter((picture) => !picture.hidden);

  // Pictures that failed go last, so the ones that loaded fill the first cells.
  gallery.append(...[...gallery.querySelectorAll('img')].filter((picture) => picture.hidden));
  const layout = galleryLayout(pictures.length);

  gallery.querySelector('.gallery-more')?.remove();
  gallery.dataset.layout = layout;

  if (layout === 'many') {
    const more = document.createElement('button');

    more.type = 'button';
    more.className = 'gallery-more';
    more.textContent = `+${pictures.length - 4}`;
    more.setAttribute('aria-label', `Show all ${pictures.length} pictures`);
    gallery.append(more);
  }
}

/** Puts a video where a picture or link was, in place of its paragraph when it was all there was. */
function placeVideo(replaced: Element, video: HTMLElement): void {
  const paragraph = replaced.parentElement;

  if (paragraph?.tagName === 'P' && meaningfulChildren(paragraph).length === 1) {
    paragraph.replaceWith(video);

    return;
  }

  replaced.replaceWith(video);
}

function videoElement(source: VideoSource, title: string): HTMLElement {
  const frame = document.createElement('div');

  frame.className = 'video';

  if (source.kind === 'file') {
    const video = document.createElement('video');

    video.src = source.src;
    video.controls = true;
    video.preload = 'metadata';
    video.playsInline = true;
    video.title = title;
    frame.append(video);

    return frame;
  }

  const play = document.createElement('button');

  play.type = 'button';
  play.dataset.player = source.player;
  play.setAttribute('aria-label', title ? `Play ${title}` : 'Play the video');

  if (source.poster) {
    const poster = document.createElement('img');

    poster.src = source.poster;
    poster.alt = '';
    poster.loading = 'lazy';
    poster.referrerPolicy = 'no-referrer';
    play.append(poster);
  }

  frame.append(play);

  return frame;
}

/** A player in place of the button that stood for it, playing. */
export function startPlayer(play: HTMLElement): void {
  const player = document.createElement('iframe');

  player.src = play.dataset.player ?? '';
  player.title = play.getAttribute('aria-label') ?? 'Video';
  player.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture';
  player.allowFullscreen = true;
  // YouTube refuses to play for a page that sends no referrer.
  player.referrerPolicy = 'strict-origin-when-cross-origin';
  player.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-presentation allow-popups');
  play.replaceWith(player);
}

function meaningfulChildren(element: Element): ChildNode[] {
  return [...element.childNodes].filter(
    (child) => child.nodeType !== Node.TEXT_NODE || child.textContent?.trim(),
  );
}
