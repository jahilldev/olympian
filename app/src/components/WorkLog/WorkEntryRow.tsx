import type { WorkEntry } from '../../model';
import { toolLabel } from '../../utility/run';
import { Icon } from '../Icon';

interface WorkEntryRowProps {
  /** A thought or a tool; words written on the way are drawn as text, not as a row. */
  entry: WorkEntry;
}

export function WorkEntryRow({ entry }: WorkEntryRowProps) {
  if (entry.kind === 'tool') {
    return (
      <li class="flex min-w-0 items-center gap-2">
        <span class="grid size-4 shrink-0 place-items-center">
          {entry.status === 'started' && <span class="dot-pulse size-1.5 rounded-full bg-accent" />}
          {entry.status === 'completed' && <Icon name="check" class="size-3.5 text-ok" />}
          {entry.status === 'failed' && <Icon name="close" class="size-3.5 text-danger" />}
        </span>
        <span class="shrink-0 font-medium text-ink/85">{toolLabel(entry.name)}</span>
        {entry.detail && (
          <span class="truncate font-mono text-[11.5px] text-muted">{entry.detail}</span>
        )}
      </li>
    );
  }

  if (entry.kind === 'thinking') {
    return (
      <li>
        <details class="group/thought">
          <summary class="focus-ring flex cursor-pointer list-none items-center gap-2 rounded-md hover:text-ink [&::-webkit-details-marker]:hidden">
            <span class="grid size-4 shrink-0 place-items-center">
              <Icon
                name="chevron"
                class="size-3 transition-transform group-open/thought:rotate-90"
              />
            </span>
            Thinking
          </summary>
          <p class="mt-1.5 ml-6 leading-relaxed whitespace-pre-wrap">{entry.text.trim()}</p>
        </details>
      </li>
    );
  }

  return null;
}
