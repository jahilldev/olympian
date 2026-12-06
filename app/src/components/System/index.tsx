import { useLoadHistory } from '../../hooks/use-load-history';
import { useSystem } from '../../hooks/use-system';
import { MEMORY_TIGHT_SHARE } from '../../model';
import {
  gigabytes,
  gpuMemoryShare,
  memoryShare,
  percent,
  sharesOfPeak,
  speedReadout,
  tokensPerSecond,
} from '../../utility/system';
import { BackLink } from '../BackLink';
import { LoadChart } from './LoadChart';
import { ProblemRow } from './ProblemRow';

export function System() {
  const system = useSystem();
  const history = useLoadHistory();
  const latest = history.at(-1);
  const speedRates = history.flatMap((load) =>
    load.speed ? [load.speed.liveTokensPerSecond] : [],
  );
  const memoryTight = latest?.memory ? memoryShare(latest.memory) >= MEMORY_TIGHT_SHARE : false;

  return (
    <div class="min-h-0 flex-1 overflow-y-auto px-4">
      <div class="mx-auto flex max-w-2xl flex-col gap-4 py-6">
        <BackLink href="/settings" label="Settings" />
        <p class="text-sm text-muted">
          The machine Olympian runs on, the services behind it and what they last complained about.
        </p>
        {latest?.speed && (
          <LoadChart
            title="Model speed"
            readout={speedReadout(latest.speed)}
            note={
              latest.speed.lastSecondsToFirstToken > 0
                ? `The last reply began after ${latest.speed.lastSecondsToFirstToken.toFixed(1)} s, most of it reading the prompt.`
                : undefined
            }
            shares={sharesOfPeak(speedRates)}
            sampleLabels={speedRates.map(tokensPerSecond)}
          />
        )}
        {latest?.memory && (
          <LoadChart
            title="Memory"
            readout={`${gigabytes(latest.memory.totalBytes - latest.memory.availableBytes)} of ${gigabytes(latest.memory.totalBytes)}`}
            note={
              memoryTight
                ? 'Nearly full: the machine may slow down or stop a program to make room.'
                : undefined
            }
            shares={history.flatMap((load) => (load.memory ? [memoryShare(load.memory)] : []))}
            tight={memoryTight}
          />
        )}
        {latest?.gpu && (
          <>
            <LoadChart
              title="Graphics card"
              readout={`${percent(latest.gpu.busyShare)} busy`}
              shares={history.flatMap((load) => (load.gpu ? [load.gpu.busyShare] : []))}
            />
            <LoadChart
              title="Graphics memory"
              readout={`${gigabytes(latest.gpu.memoryUsedBytes)} of ${gigabytes(latest.gpu.memoryTotalBytes)}`}
              note="Where a loaded model sits."
              shares={history.flatMap((load) => (load.gpu ? [gpuMemoryShare(load.gpu)] : []))}
            />
          </>
        )}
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
