import { Link } from 'wouter-preact';
import type { WatchedRun } from '../../model';

interface WatchedRunNoteProps {
  run: WatchedRun;
}

/** What stands where the composer would, in a session that is a scheduled job's run. */
export function WatchedRunNote({ run }: WatchedRunNoteProps) {
  return (
    <div class="flex items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3 text-sm">
      {run.running && <span class="dot-pulse size-2 shrink-0 rounded-full bg-accent" />}
      <p class="min-w-0 flex-1 text-muted">
        {run.running
          ? `${run.jobName} is running. This is its work as it happens.`
          : `This is the latest run of ${run.jobName}. To talk about its result, use Ask about this on the task.`}
      </p>
      <Link
        href={`/schedule/${run.jobId}`}
        class="focus-ring shrink-0 rounded-full border border-line px-3 py-1.5 font-medium transition-colors hover:border-accent/50"
      >
        Open task
      </Link>
    </div>
  );
}
