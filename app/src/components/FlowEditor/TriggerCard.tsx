import { Link } from 'wouter-preact';
import { useCopied } from '../../hooks/use-copied';
import { FLOW_TRIGGER_CHOICES, type FlowTrigger, type Job } from '../../model';
import { hookAddress, triggerOfType } from '../../utility/flows';
import { Icon } from '../Icon';

interface TriggerCardProps {
  trigger: FlowTrigger;
  jobs: Job[];
  /** The key a new address is made from, should a web call be picked. */
  hookKey: string;
  onChange: (trigger: FlowTrigger) => void;
}

const FIELD_CLASS =
  'focus-ring w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-[15px] placeholder:text-muted';

/** What starts the flow: a person, a task or watch, a repository's release, or another program. */
export function TriggerCard({ trigger, jobs, hookKey, onChange }: TriggerCardProps) {
  const { copiedId, copy } = useCopied();
  const defaults = { jobId: jobs[0]?.id ?? null, hookKey };

  return (
    <section class="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4">
      <h3 class="flex items-center gap-2 text-xs font-medium tracking-wide text-muted uppercase">
        <Icon name="bolt" class="size-4 text-accent" />
        Starts
      </h3>
      <div class="flex flex-wrap gap-1.5">
        {FLOW_TRIGGER_CHOICES.map(({ type, label, icon }) => {
          const chosen = trigger.type === type;

          return (
            <button
              key={type}
              type="button"
              class={`focus-ring flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm transition-colors disabled:opacity-40 ${
                chosen
                  ? 'border-accent bg-accent/10 text-accent'
                  : 'border-line text-muted hover:text-ink'
              }`}
              aria-pressed={chosen}
              disabled={type === 'job' && jobs.length === 0}
              onClick={() => onChange(triggerOfType(type, trigger, defaults))}
            >
              <Icon name={icon} class="size-4" />
              {label}
            </button>
          );
        })}
      </div>
      {trigger.type === 'job' && (
        <>
          <select
            class={FIELD_CLASS}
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
      {trigger.type === 'release' && (
        <>
          <input
            class={FIELD_CLASS}
            placeholder="owner/repository"
            aria-label="The GitHub repository whose releases start the flow"
            autoCapitalize="off"
            autoCorrect="off"
            value={trigger.repository}
            onInput={(event) =>
              onChange({ type: 'release', repository: event.currentTarget.value.trim() })
            }
          />
          <p class="text-xs text-muted">
            A public repository on GitHub, looked at every fifteen minutes. The first step is given
            the release and its notes. Releases already out do not start it.
          </p>
        </>
      )}
      {trigger.type === 'hook' && (
        <>
          <div class="flex items-center gap-2">
            <code class="min-w-0 flex-1 truncate rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-[13px]">
              {hookAddress(location.origin, trigger.key)}
            </code>
            <button
              type="button"
              class="focus-ring flex shrink-0 items-center gap-1.5 rounded-full border border-line px-3.5 py-2 text-sm text-muted hover:text-ink"
              onClick={() => void copy(trigger.key, hookAddress(location.origin, trigger.key))}
            >
              <Icon name={copiedId === trigger.key ? 'check' : 'copy'} class="size-4" />
              {copiedId === trigger.key ? 'Copied' : 'Copy'}
            </button>
          </div>
          <p class="text-xs text-muted">
            A POST to this address starts the flow once it is saved, and the first step is given
            whatever JSON it carries. It answers only on your own network.
          </p>
        </>
      )}
      {jobs.length === 0 && trigger.type === 'manual' && (
        <p class="text-xs text-muted">
          To start it on a schedule, first add a{' '}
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
