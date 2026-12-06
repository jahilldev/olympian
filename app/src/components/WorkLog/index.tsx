import { WORK_SUMMARY_ICONS, type WorkEntry } from '../../model';
import { workBlocks, workIcons, workSummary } from '../../utility/run';
import { Icon } from '../Icon';
import { WorkBlocks } from './WorkBlocks';

interface WorkLogProps {
  work: WorkEntry[];
}

/** What went into a finished reply, folded to one line; opened, it reads as it did while being written. */
export function WorkLog({ work }: WorkLogProps) {
  if (work.length === 0) {
    return null;
  }

  const icons = workIcons(work).slice(0, WORK_SUMMARY_ICONS);

  return (
    <details class="group">
      <summary class="focus-ring -ml-1 flex cursor-pointer list-none items-center gap-1.5 rounded-md px-1 py-0.5 text-[13px] text-muted hover:text-ink [&::-webkit-details-marker]:hidden">
        <Icon name="chevron" class="size-3 shrink-0 transition-transform group-open:rotate-90" />
        <span class="flex shrink-0 -space-x-1.5">
          {(icons.length > 0 ? icons : (['thought'] as const)).map((icon) => (
            <span
              key={icon}
              class="grid size-6 place-items-center rounded-full border border-line bg-surface"
            >
              <Icon name={icon} class="size-3" />
            </span>
          ))}
        </span>
        <span class="truncate">{workSummary(work)}</span>
        <span class="shrink-0 text-muted/70">
          · {work.length} {work.length === 1 ? 'step' : 'steps'}
        </span>
      </summary>
      <div class="mt-3 mb-1 flex flex-col gap-3">
        <WorkBlocks blocks={workBlocks(work)} />
      </div>
    </details>
  );
}
