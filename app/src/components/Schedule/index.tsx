import { Link } from 'wouter-preact';
import type { Job, Project } from '../../model';
import { newJobAddress, newWatchAddress } from '../../utility/schedule';
import { Icon } from '../Icon';
import { JobCard } from '../JobCard';

interface ScheduleProps {
  /** Null while the first load is out. */
  jobs: Job[] | null;
  /** Given on the overview, where each task names its project; left out inside a project. */
  projects?: Project[];
  /** The project a task or watch started here joins; null on the overview. */
  projectId: string | null;
  error: string | null;
  onPause: (jobId: string) => void;
  onResume: (jobId: string) => void;
  onRunNow: (jobId: string) => void;
}

/** A list of tasks and watches with what each is doing now, and the way to a new one. */
export function Schedule(props: ScheduleProps) {
  const { jobs, projects, projectId, error, onPause, onResume, onRunNow } = props;

  return (
    <div class="flex flex-col gap-4">
      <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <p class="text-sm text-muted">
          Tasks Olympian runs on its own, and things it keeps an eye on.
        </p>
        <div class="flex shrink-0 items-center gap-2">
          <Link
            href={newWatchAddress(projectId)}
            class="focus-ring flex items-center gap-1.5 rounded-full border border-line px-4 py-2 text-sm font-medium transition-colors hover:border-accent/50"
          >
            <Icon name="eye" class="size-4" />
            New watch
          </Link>
          <Link
            href={newJobAddress(projectId)}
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
          {projectId
            ? 'Nothing scheduled in this project yet. A task or watch here is told what the project’s chats are told.'
            : 'Nothing scheduled yet. Add a task or a watch here, or ask for one in a chat.'}
        </p>
      )}
      <ul class="flex flex-col gap-2">
        {(jobs ?? []).map((job) => (
          <JobCard
            key={job.id}
            job={job}
            projectName={projects?.find((project) => project.id === job.projectId)?.name ?? null}
            onPause={() => onPause(job.id)}
            onResume={() => onResume(job.id)}
            onRunNow={() => onRunNow(job.id)}
          />
        ))}
      </ul>
    </div>
  );
}
