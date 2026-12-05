import DOMPurify from 'dompurify';
import { marked } from 'marked';
import { withLeadIns } from './lead-ins';

DOMPurify.addHook('afterSanitizeAttributes', (node) => {
  if (node.tagName === 'A') {
    node.setAttribute('target', '_blank');
    node.setAttribute('rel', 'noopener noreferrer');
  }
});

/** Markdown as HTML safe to insert: the assistant's text quotes pages from the open web. */
export function safeHtml(markdown: string): string {
  return DOMPurify.sanitize(
    marked.parse(withLeadIns(markdown), { async: false, breaks: true, gfm: true }),
  );
}
