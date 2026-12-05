import type { JobRun } from '../../model';
import { dateTime } from '../../utility/time';
import { FileChips } from '../FileChips';
import { Icon } from '../Icon';
import { Markdown } from '../Markdown';

interface JobRunsProps {
  /** Null while loading. */
  runs: JobRun[] | null;
  /** Starts a chat that has the run's result attached. */
  onAsk: (run: JobRun) => void;
}

export function JobRuns({ runs, onAsk }: JobRunsProps) {
  if (runs === null) {
    return null;
  }

  if (runs.length === 0) {
    return <p class="text-sm text-muted">This task has not run yet.</p>;
  }

  return (
    <ul class="flex flex-col gap-2">
      {runs.map((run, index) => (
        <li key={run.ranAt}>
          <details class="group rounded-xl border border-line bg-surface" open={index === 0}>
            <summary class="focus-ring cursor-pointer list-none rounded-xl px-4 py-3 text-sm font-medium">
              {dateTime(run.ranAt)}
            </summary>
            <div class="flex flex-col gap-3 border-t border-line px-4 py-3">
              <Markdown text={run.output} />
              <FileChips files={run.files} />
              <button
                type="button"
                class="focus-ring flex items-center gap-1.5 self-start rounded-full border border-line px-3 py-1.5 text-sm transition-colors hover:border-accent/50"
                onClick={() => onAsk(run)}
              >
                <Icon name="chat" class="size-4 text-muted" />
                Ask about this
              </button>
            </div>
          </details>
        </li>
      ))}
    </ul>
  );
}
