import { useLayoutEffect, useRef } from 'preact/hooks';
import type { PicturePlace } from '../model';
import { markdownBlocks, safeHtml, withMedia } from '../utility/markdown';
import { pictureSource } from '../utility/pictures';
import { webImageUrl, workspaceImageUrl } from '../service';

interface DrawnBlock {
  raw: string;
  nodes: ChildNode[];
}

/**
 * Keeps an element's children as the given Markdown, block by block. Only the blocks that
 * changed are drawn again: in a reply being written that is the last one, so a long answer
 * costs no more per word than a short one, and a picture higher up is not fetched again.
 * The blocks are the element's own children, not wrapped, so styles that look at what follows
 * what still hold. Given `linkAddress`, a link it gives an address for points there and opens in
 * the app, not in a new tab. Pictures are shown from the copies the server keeps in
 * `picturePlace`'s folder, and a path in a document is read from the document's folder.
 */
export function useMarkdownBlocks<Container extends HTMLElement>(
  markdown: string,
  linkAddress?: (href: string) => string | null,
  picturePlace: PicturePlace = { folder: '', documentPath: null },
) {
  const container = useRef<Container>(null);
  const drawnBlocks = useRef<DrawnBlock[]>([]);

  useLayoutEffect(() => {
    const element = container.current;

    if (!element) {
      return;
    }

    const raws = markdownBlocks(markdown);
    const firstChanged = raws.findIndex((raw, index) => raw !== drawnBlocks.current[index]?.raw);
    const keptCount = firstChanged === -1 ? raws.length : firstChanged;

    drawnBlocks.current
      .splice(keptCount)
      .forEach((staleBlock) => staleBlock.nodes.forEach((node) => node.remove()));

    for (const raw of raws.slice(keptCount)) {
      const parsed = document.createElement('template');

      // The HTML is sanitised by `safeHtml`.
      parsed.innerHTML = safeHtml(raw);

      if (linkAddress) {
        for (const anchor of parsed.content.querySelectorAll('a[href]')) {
          const address = linkAddress(anchor.getAttribute('href') ?? '');

          if (address) {
            anchor.setAttribute('href', address);
            anchor.removeAttribute('target');
            anchor.removeAttribute('rel');
          }
        }
      }

      withMedia(parsed.content);

      for (const picture of parsed.content.querySelectorAll('img')) {
        const source = pictureSource(picture.getAttribute('src') ?? '', picturePlace.documentPath);

        if (source) {
          picture.src =
            source.kind === 'web'
              ? webImageUrl(source.url, picturePlace.folder)
              : workspaceImageUrl(source.path);
        }
      }

      const nodes = [...parsed.content.childNodes];

      element.append(...nodes);
      drawnBlocks.current.push({ raw, nodes });
    }
  }, [markdown]);

  return container;
}
