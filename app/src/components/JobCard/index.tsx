import { Link } from 'wouter-preact';
import type { Job } from '../../model';
import { dateTime } from '../../utility/time';
import { Icon } from '../Icon';

interface JobCardProps {
  job: Job;
  onPause: () => void;
  onResume: () => void;
  onRunNow: () => void;
}

export function JobCard({ job, onPause, onResume, onRunNow }: JobCardProps) {
  const failed = job.lastStatus === 'error';

  return (
    <li class="flex items-center gap-2 rounded-xl border border-line bg-surface p-2 pl-4">
      <Link href={`/schedule/${job.id}`} class="focus-ring min-w-0 flex-1 rounded-md py-1.5">
        <p class="flex items-center gap-2 text-[15px] font-medium">
          <span class="truncate">{job.name}</span>
          {job.paused && (
            <span class="shrink-0 rounded-full bg-raised px-2 py-0.5 text-[11px] font-medium text-muted">
              Paused
            </span>
          )}
          {failed && (
            <span class="shrink-0 rounded-full bg-danger/15 px-2 py-0.5 text-[11px] font-medium text-danger">
              Failed
            </span>
          )}
        </p>
        <p class="truncate text-sm text-muted">
          {job.schedule}
          {job.nextRunAt && !job.paused && ` · next ${dateTime(job.nextRunAt)}`}
          {job.repeat !== null && ` · ${job.runsCompleted} of ${job.repeat} runs`}
        </p>
      </Link>
      <button
        type="button"
        class="focus-ring rounded-lg p-2 text-muted hover:text-ink"
        aria-label={`Run ${job.name} now`}
        onClick={onRunNow}
      >
        <Icon name="play" class="size-[18px]" />
      </button>
      <button
        type="button"
        class="focus-ring rounded-lg p-2 text-muted hover:text-ink"
        aria-label={job.paused ? `Resume ${job.name}` : `Pause ${job.name}`}
        onClick={job.paused ? onResume : onPause}
      >
        <Icon name={job.paused ? 'check' : 'pause'} class="size-[18px]" />
      </button>
    </li>
  );
}
