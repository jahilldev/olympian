import { useLocation } from 'wouter-preact';
import type { PicturePlace } from '../../model';
import { useMarkdownBlocks } from '../../hooks/use-markdown-blocks';
import { usePictureFolder } from '../../hooks/use-picture-folder';
import { useSmoothText } from '../../hooks/use-smooth-text';
import { layOutGallery, startPlayer } from '../../utility/markdown';

interface MarkdownProps {
  text: string;
  /** Whether the text is still being written, so it is shown flowing in, not in bursts. */
  flowing?: boolean;
  /**
   * Where a link opens in the app, or null for one that opens as a web page in a new tab. Read
   * once per block as it is drawn, so a new function needs a new `key`.
   */
  linkAddress?: (href: string) => string | null;
  /** Where its pictures are kept; the chat's folder, read from no document, when absent. */
  picturePlace?: PicturePlace;
}

export function Markdown({ text, flowing = false, linkAddress, picturePlace }: MarkdownProps) {
  const chatPictureFolder = usePictureFolder();
  const [, navigate] = useLocation();
  const container = useMarkdownBlocks<HTMLDivElement>(
    useSmoothText(text, flowing),
    linkAddress,
    picturePlace ?? { folder: chatPictureFolder, documentPath: null },
  );

  return (
    <div
      ref={container}
      class="reply-text prose max-w-none break-words text-[15px] leading-[1.7] text-ink prose-headings:font-semibold prose-headings:text-ink prose-strong:text-ink prose-a:text-accent prose-a:no-underline hover:prose-a:underline prose-code:rounded prose-code:bg-raised prose-code:px-1 prose-code:py-0.5 prose-code:text-[0.9em] prose-code:font-normal prose-code:text-ink prose-code:before:content-none prose-code:after:content-none prose-pre:border prose-pre:border-line prose-pre:bg-raised prose-pre:text-[13px] prose-pre:text-ink prose-blockquote:border-line prose-blockquote:font-normal prose-blockquote:text-muted prose-blockquote:not-italic prose-hr:border-line prose-th:text-ink prose-li:marker:text-muted"
      // A picture whose address no longer answers is taken out, not left as a broken frame.
      onErrorCapture={(event) => {
        if (event.target instanceof HTMLImageElement) {
          event.target.hidden = true;

          const gallery = event.target.closest<HTMLElement>('.gallery');

          if (gallery) {
            layOutGallery(gallery);
          }
        }
      }}
      onClick={(event) => {
        const play =
          event.target instanceof Element
            ? event.target.closest<HTMLElement>('[data-player]')
            : null;

        if (play) {
          startPlayer(play);
          return;
        }

        const more = event.target instanceof Element ? event.target.closest('.gallery-more') : null;

        if (more) {
          more.parentElement?.classList.add('open');
          more.remove();
          return;
        }

        const anchor = event.target instanceof Element ? event.target.closest('a') : null;
        const plainClick =
          event.button === 0 &&
          !event.metaKey &&
          !event.ctrlKey &&
          !event.shiftKey &&
          !event.altKey;

        if (anchor && !anchor.hasAttribute('target') && plainClick) {
          event.preventDefault();
          navigate(anchor.getAttribute('href') ?? '');
          return;
        }

        if (event.target instanceof HTMLImageElement && !event.target.closest('a')) {
          window.open(event.target.src, '_blank', 'noopener');
        }
      }}
    />
  );
}
