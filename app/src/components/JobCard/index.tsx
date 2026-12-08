import { Link } from 'wouter-preact';
import type { Job } from '../../model';
import { dateTime } from '../../utility/time';
import { Icon } from '../Icon';

interface JobCardProps {
  job: Job;
  /** The name of its project, when it is shown outside one. */
  projectName: string | null;
  onPause: () => void;
  onResume: () => void;
  onRunNow: () => void;
}

export function JobCard({ job, projectName, onPause, onResume, onRunNow }: JobCardProps) {
  const failed = job.lastStatus === 'error';
  // A press while a run is under way would queue another after it.
  const busy = job.running || job.starting;

  return (
    <li class="flex items-center gap-2 rounded-xl border border-line bg-surface p-2 pl-4">
      <Link href={`/schedule/${job.id}`} class="focus-ring min-w-0 flex-1 rounded-md py-1.5">
        <p class="flex items-center gap-2 text-[15px] font-medium">
          {job.watch !== null && <Icon name="eye" class="size-4 shrink-0 text-accent" />}
          <span class="truncate">{job.name}</span>
          {(job.running || job.starting) && (
            <span class="flex shrink-0 items-center gap-1.5 rounded-full bg-accent/15 px-2 py-0.5 text-[11px] font-medium text-accent">
              <span class="dot-pulse size-1.5 rounded-full bg-accent" />
              {job.running ? 'Running' : 'Starting'}
            </span>
          )}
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
          {projectName && `${projectName} · `}
          {job.watch !== null && 'Watch · '}
          {job.schedule}
          {job.nextRunAt && !job.paused && !job.starting && ` · next ${dateTime(job.nextRunAt)}`}
          {job.repeat !== null && ` · ${job.runsCompleted} of ${job.repeat} runs`}
        </p>
      </Link>
      <button
        type="button"
        class="focus-ring rounded-lg p-2 text-muted hover:text-ink disabled:opacity-30 disabled:hover:text-muted"
        aria-label={busy ? `${job.name} is already running` : `Run ${job.name} now`}
        title={busy ? 'Already running' : 'Run now'}
        disabled={busy}
        onClick={onRunNow}
      >
        <Icon name="play" class="size-[18px]" />
      </button>
      <button
        type="button"
        class="focus-ring rounded-lg p-2 text-muted hover:text-ink"
        aria-label={job.paused ? `Resume ${job.name}` : `Pause ${job.name}`}
        title={job.paused ? 'Resume its schedule' : 'Pause its schedule'}
        onClick={job.paused ? onResume : onPause}
      >
        <Icon name={job.paused ? 'check' : 'pause'} class="size-[18px]" />
      </button>
    </li>
  );
}
