import { useMarkdownBlocks } from '../../hooks/use-markdown-blocks';
import { useSmoothText } from '../../hooks/use-smooth-text';

interface MarkdownProps {
  text: string;
  /** Whether the text is still being written, so it is shown flowing in, not in bursts. */
  flowing?: boolean;
}

export function Markdown({ text, flowing = false }: MarkdownProps) {
  const container = useMarkdownBlocks<HTMLDivElement>(useSmoothText(text, flowing));

  return (
    <div
      ref={container}
      class="reply-text prose max-w-none break-words text-[15px] leading-[1.7] text-ink prose-headings:font-semibold prose-headings:text-ink prose-strong:text-ink prose-a:text-accent prose-a:no-underline hover:prose-a:underline prose-code:rounded prose-code:bg-raised prose-code:px-1 prose-code:py-0.5 prose-code:text-[0.9em] prose-code:font-normal prose-code:text-ink prose-code:before:content-none prose-code:after:content-none prose-pre:border prose-pre:border-line prose-pre:bg-raised prose-pre:text-[13px] prose-pre:text-ink prose-blockquote:border-line prose-blockquote:font-normal prose-blockquote:text-muted prose-blockquote:not-italic prose-hr:border-line prose-th:text-ink prose-li:marker:text-muted"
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
