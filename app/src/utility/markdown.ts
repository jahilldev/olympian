import DOMPurify from 'dompurify';
import { marked } from 'marked';
import { withLeadIns } from './lead-ins';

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
  return marked
    .lexer(markdown, { breaks: true, gfm: true })
    .map((token) => token.raw)
    .filter((raw) => raw.trim());
}
