import { MEMORY_TIGHT_SHARE, type System } from '../../model';
import { gigabytes, memoryShare } from '../../utility/system';

interface MemoryMeterProps {
  memory: NonNullable<System['memory']>;
}

export function MemoryMeter({ memory }: MemoryMeterProps) {
  const usedShare = memoryShare(memory);
  const tight = usedShare >= MEMORY_TIGHT_SHARE;

  return (
    <section class="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4">
      <div class="flex items-baseline justify-between gap-3">
        <h2 class="text-[15px] font-medium">Memory</h2>
        <p class="text-sm text-muted tabular-nums">
          {gigabytes(memory.totalBytes - memory.availableBytes)} of {gigabytes(memory.totalBytes)}
        </p>
      </div>
      <div
        class="h-1.5 overflow-hidden rounded-full bg-raised"
        role="meter"
        aria-label="Memory in use"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(usedShare * 100)}
      >
        <span
          class={`block h-full rounded-full ${tight ? 'bg-danger' : 'bg-accent'}`}
          style={{ width: `${Math.round(usedShare * 100)}%` }}
        />
      </div>
      <p class="text-xs text-muted">
        {tight
          ? 'Nearly full: a larger model may be slow to load, or fail to.'
          : `${gigabytes(memory.availableBytes)} free for a model to load into.`}
      </p>
    </section>
  );
}
