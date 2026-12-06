import { useMemo } from 'preact/hooks';
import { safeHtml } from '../../utility/markdown';

interface MarkdownProps {
  text: string;
}

export function Markdown({ text }: MarkdownProps) {
  const html = useMemo(() => safeHtml(text), [text]);

  return (
    <div
      class="reply-text prose max-w-none break-words text-[15px] leading-[1.7] text-ink prose-headings:font-semibold prose-headings:text-ink prose-strong:text-ink prose-a:text-accent prose-a:no-underline hover:prose-a:underline prose-code:rounded prose-code:bg-raised prose-code:px-1 prose-code:py-0.5 prose-code:text-[0.9em] prose-code:font-normal prose-code:text-ink prose-code:before:content-none prose-code:after:content-none prose-pre:border prose-pre:border-line prose-pre:bg-raised prose-pre:text-[13px] prose-pre:text-ink prose-blockquote:border-line prose-blockquote:font-normal prose-blockquote:text-muted prose-blockquote:not-italic prose-hr:border-line prose-th:text-ink prose-li:marker:text-muted"
      // The HTML is sanitised by `safeHtml`.
      dangerouslySetInnerHTML={{ __html: html }}
      // A picture whose address no longer answers is taken out, not left as a broken frame.
      onErrorCapture={(event) => {
        if (event.target instanceof HTMLImageElement) {
          event.target.hidden = true;
        }
      }}
      onClick={(event) => {
        if (event.target instanceof HTMLImageElement && !event.target.closest('a')) {
          window.open(event.target.src, '_blank', 'noopener');
        }
      }}
    />
  );
}
