import { useMemo } from 'preact/hooks';
import { safeHtml } from '../../utility/markdown';

interface MarkdownProps {
  text: string;
}

export function Markdown({ text }: MarkdownProps) {
  const html = useMemo(() => safeHtml(text), [text]);

  return (
    <div
      class="prose prose-sm max-w-none break-words text-ink prose-headings:font-semibold prose-headings:text-ink prose-strong:text-ink prose-a:text-accent prose-a:no-underline hover:prose-a:underline prose-code:rounded prose-code:bg-raised prose-code:px-1 prose-code:py-0.5 prose-code:text-ink prose-code:before:content-none prose-code:after:content-none prose-pre:border prose-pre:border-line prose-pre:bg-raised prose-pre:text-ink prose-blockquote:border-line prose-blockquote:text-muted prose-hr:border-line prose-th:text-ink prose-li:marker:text-muted"
      // The HTML is sanitised by `safeHtml`.
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
