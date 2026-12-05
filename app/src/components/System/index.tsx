import { useSystem } from '../../hooks/use-system';
import { BackLink } from '../BackLink';
import { MemoryMeter } from './MemoryMeter';
import { ProblemRow } from './ProblemRow';

export function System() {
  const system = useSystem();

  return (
    <div class="min-h-0 flex-1 overflow-y-auto px-4">
      <div class="mx-auto flex max-w-2xl flex-col gap-4 py-6">
        <BackLink href="/settings" label="Settings" />
        <p class="text-sm text-muted">
          The machine Achilles runs on, the services behind it and what they last complained about.
        </p>
        {system?.memory && <MemoryMeter memory={system.memory} />}
        {system && (
          <ul class="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
            {system.services.map((service) => (
              <li key={service.name} class="flex items-center gap-3 px-4 py-3">
                <span
                  class={`size-2 shrink-0 rounded-full ${service.running ? 'bg-ok' : 'bg-danger'}`}
                />
                <span class="min-w-0 flex-1 text-[15px]">{service.name}</span>
                <span class="shrink-0 truncate text-sm text-muted">
                  {service.detail ?? (service.running ? 'Running' : 'Not answering')}
                </span>
              </li>
            ))}
          </ul>
        )}
        {system && (
          <section class="flex flex-col gap-2">
            <h2 class="px-1 text-xs font-medium tracking-wide text-muted uppercase">
              Recent problems
            </h2>
            {system.problems.length === 0 ? (
              <p class="px-1 text-sm text-muted">Nothing has been logged.</p>
            ) : (
              <ul class="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
                {system.problems.map((problem) => (
                  <ProblemRow key={`${problem.at}-${problem.message}`} problem={problem} />
                ))}
              </ul>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
