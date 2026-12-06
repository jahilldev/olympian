import { useSmoothText } from '../../hooks/use-smooth-text';
import { useStickToEnd } from '../../hooks/use-stick-to-end';
import { thoughtTail } from '../../utility/run';
import { StepBadge } from './StepBadge';

interface ThoughtBubbleProps {
  text: string;
  /** Whether this is being thought now. */
  live: boolean;
}

/**
 * A thought: closed, a bubble with the line it has reached beside it while it is being thought;
 * opened, the whole of it, following the words as they arrive.
 */
export function ThoughtBubble({ text, live }: ThoughtBubbleProps) {
  const shownText = useSmoothText(text, live);
  const { box, onScroll } = useStickToEnd<HTMLParagraphElement>(shownText, live);

  return (
    <li class="relative pb-3 last:pb-0">
      <span class="absolute top-7 bottom-0 left-3.5 w-px bg-line [li:last-child>&]:hidden" />
      <details class="group/thought">
        <summary
          class="focus-ring flex cursor-pointer list-none items-center gap-3 rounded-full [&::-webkit-details-marker]:hidden"
          aria-label={live ? 'Thinking: show the reasoning' : 'Show the reasoning'}
        >
          <StepBadge icon="thought" status={live ? 'started' : 'completed'} />
          <span class="shrink-0 text-[13px] font-medium text-ink">
            {live ? 'Thinking' : 'Thought'}
          </span>
          {live && (
            <span class="min-w-0 truncate text-[12.5px] text-muted italic group-open/thought:hidden">
              {thoughtTail(shownText)}
            </span>
          )}
          <span class="shrink-0 text-[12px] text-muted group-open/thought:hidden [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/thought:opacity-100">
            Show
          </span>
        </summary>
        <p
          ref={box}
          class="mt-2 ml-10 max-h-72 overflow-y-auto rounded-2xl rounded-tl-md bg-raised px-4 py-3 text-[13px] leading-relaxed whitespace-pre-wrap text-ink/80"
          onScroll={onScroll}
        >
          {shownText.trim()}
          {live && <span class="dot-pulse ml-1 inline-block size-1.5 rounded-full bg-accent" />}
        </p>
      </details>
    </li>
  );
}
