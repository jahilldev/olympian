import type { JobRun } from '../../model';
import { dateTime } from '../../utility/time';
import { FileChips } from '../FileChips';
import { Markdown } from '../Markdown';

interface JobRunsProps {
  /** Null while loading. */
  runs: JobRun[] | null;
}

export function JobRuns({ runs }: JobRunsProps) {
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
            </div>
          </details>
        </li>
      ))}
    </ul>
  );
}
