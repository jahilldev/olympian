import { Link } from 'wouter-preact';
import type { FlowTrigger, Job } from '../../model';
import { Icon } from '../Icon';

interface TriggerCardProps {
  trigger: FlowTrigger;
  jobs: Job[];
  onChange: (trigger: FlowTrigger) => void;
}

const CHOICE_CLASS =
  'focus-ring flex-1 rounded-full px-3 py-2 text-sm font-medium transition-colors';

/** What starts the flow: a person, or a task or watch from the schedule. */
export function TriggerCard({ trigger, jobs, onChange }: TriggerCardProps) {
  const byJob = trigger.type === 'job';

  return (
    <section class="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4">
      <h3 class="flex items-center gap-2 text-xs font-medium tracking-wide text-muted uppercase">
        <Icon name="bolt" class="size-4 text-accent" />
        Starts
      </h3>
      <div class="flex gap-1 rounded-full bg-raised p-1">
        <button
          type="button"
          class={`${CHOICE_CLASS} ${byJob ? 'text-muted' : 'bg-surface text-ink shadow-sm'}`}
          aria-pressed={!byJob}
          onClick={() => onChange({ type: 'manual' })}
        >
          By hand
        </button>
        <button
          type="button"
          class={`${CHOICE_CLASS} ${byJob ? 'bg-surface text-ink shadow-sm' : 'text-muted'}`}
          aria-pressed={byJob}
          disabled={jobs.length === 0}
          onClick={() => onChange({ type: 'job', jobId: jobs[0].id })}
        >
          A task or watch
        </button>
      </div>
      {byJob && (
        <>
          <select
            class="focus-ring w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-[15px]"
            aria-label="The task or watch that starts the flow"
            value={trigger.jobId}
            onChange={(event) => onChange({ type: 'job', jobId: event.currentTarget.value })}
          >
            {!jobs.some((job) => job.id === trigger.jobId) && (
              <option value={trigger.jobId}>A task or watch that is gone</option>
            )}
            {jobs.map((job) => (
              <option key={job.id} value={job.id}>
                {job.watch === null ? `After “${job.name}” runs` : `When “${job.name}” changes`}
              </option>
            ))}
          </select>
          <p class="text-xs text-muted">
            The first step is given what it reported. A watch starts the flow only when something
            changed.
          </p>
        </>
      )}
      {jobs.length === 0 && (
        <p class="text-xs text-muted">
          To start it on its own, first add a{' '}
          <Link href="/schedule/watch" class="text-accent">
            watch
          </Link>{' '}
          or a{' '}
          <Link href="/schedule/new" class="text-accent">
            task
          </Link>
          .
        </p>
      )}
    </section>
  );
}
