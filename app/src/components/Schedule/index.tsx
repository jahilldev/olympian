import { Link } from 'wouter-preact';
import type { Job } from '../../model';
import { Icon } from '../Icon';
import { JobCard } from '../JobCard';

interface ScheduleProps {
  /** Null while the first load is out. */
  jobs: Job[] | null;
  error: string | null;
  onPause: (jobId: string) => void;
  onResume: (jobId: string) => void;
  onRunNow: (jobId: string) => void;
}

export function Schedule({ jobs, error, onPause, onResume, onRunNow }: ScheduleProps) {
  return (
    <div class="min-h-0 flex-1 overflow-y-auto px-4">
      <div class="mx-auto flex max-w-2xl flex-col gap-4 py-6">
        <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <p class="text-sm text-muted">
            Tasks Achilles runs on its own, and things it keeps an eye on.
          </p>
          <div class="flex shrink-0 items-center gap-2">
            <Link
              href="/schedule/watch"
              class="focus-ring flex items-center gap-1.5 rounded-full border border-line px-4 py-2 text-sm font-medium transition-colors hover:border-accent/50"
            >
              <Icon name="eye" class="size-4" />
              New watch
            </Link>
            <Link
              href="/schedule/new"
              class="focus-ring flex items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-sm font-medium text-accent-ink"
            >
              <Icon name="plus" class="size-4" />
              New task
            </Link>
          </div>
        </div>
        {error && <p class="text-sm text-danger">{error}</p>}
        {jobs?.length === 0 && (
          <p class="rounded-xl border border-dashed border-line px-4 py-10 text-center text-sm text-muted">
            Nothing scheduled yet. Add a task or a watch here, or ask for one in a chat.
          </p>
        )}
        <ul class="flex flex-col gap-2">
          {(jobs ?? []).map((job) => (
            <JobCard
              key={job.id}
              job={job}
              onPause={() => onPause(job.id)}
              onResume={() => onResume(job.id)}
              onRunNow={() => onRunNow(job.id)}
            />
          ))}
        </ul>
      </div>
    </div>
  );
}
