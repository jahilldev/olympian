import type { Helper } from '../../model';
import { helpersHeading, helperStartTime } from '../../utility/helpers';

interface HelpersNoteProps {
  helpers: Helper[];
}

/** The helpers a chat handed work to, still at it after its reply has ended. */
export function HelpersNote({ helpers }: HelpersNoteProps) {
  return (
    <section
      class="flex flex-col gap-2 rounded-xl border border-line bg-surface px-4 py-3"
      aria-label="Helpers at work"
      aria-live="polite"
    >
      <div class="flex items-center gap-2.5">
        <span class="dot-pulse size-2 shrink-0 rounded-full bg-accent" />
        <p class="text-sm font-medium">{helpersHeading(helpers.length)}</p>
      </div>
      <ul class="flex flex-col gap-1.5 pl-4.5">
        {helpers.map((helper, index) => (
          <li key={index} class="flex items-baseline gap-2 text-sm text-muted">
            <span class="line-clamp-2 min-w-0 flex-1">{helper.goal || 'Working'}</span>
            <span class="shrink-0 text-xs">since {helperStartTime(helper.startedAt)}</span>
          </li>
        ))}
      </ul>
      <p class="pl-4.5 text-xs text-muted">The chat picks up what they find when they finish.</p>
    </section>
  );
}
