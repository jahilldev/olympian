import { useLayoutEffect, useRef } from 'preact/hooks';
import { markdownBlocks, safeHtml } from '../utility/markdown';

interface DrawnBlock {
  raw: string;
  nodes: ChildNode[];
}

/**
 * Keeps an element's children as the given Markdown, block by block. Only the blocks that
 * changed are drawn again: in a reply being written that is the last one, so a long answer
 * costs no more per word than a short one, and a picture higher up is not fetched again.
 * The blocks are the element's own children, not wrapped, so styles that look at what follows
 * what still hold.
 */
export function useMarkdownBlocks<Container extends HTMLElement>(markdown: string) {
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

      const nodes = [...parsed.content.childNodes];

      element.append(...nodes);
      drawnBlocks.current.push({ raw, nodes });
    }
  }, [markdown]);

  return container;
}
