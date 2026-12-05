import { useState } from 'preact/hooks';
import type { DayUsage } from '../../model';
import { compactCount } from '../../utility/sessions';
import { dayLabel } from '../../utility/usage';

interface DayColumnsProps {
  /** Oldest first. */
  days: DayUsage[];
}

/** One column per day. The day under the pointer, or the latest, is read out above the plot. */
export function DayColumns({ days }: DayColumnsProps) {
  const [inspectedDay, setInspectedDay] = useState<string | null>(null);
  const highestTokens = Math.max(1, ...days.map((day) => day.tokens));
  const readout = days.find((day) => day.day === inspectedDay) ?? days.at(-1);

  return (
    <figure class="flex flex-col gap-2">
      <figcaption class="flex items-baseline justify-between text-sm" aria-live="polite">
        <span class="text-muted">{readout ? dayLabel(readout.day) : ''}</span>
        <span class="font-medium tabular-nums">{compactCount(readout?.tokens ?? 0)} tokens</span>
      </figcaption>
      <ol
        class="flex h-32 items-end gap-0.5 border-b border-line"
        onPointerLeave={() => setInspectedDay(null)}
      >
        {days.map((day) => (
          <li key={day.day} class="flex h-full flex-1 items-end">
            <button
              type="button"
              class="group focus-ring flex h-full w-full items-end rounded-t"
              aria-label={`${dayLabel(day.day)}: ${compactCount(day.tokens)} tokens`}
              onPointerEnter={() => setInspectedDay(day.day)}
              onFocus={() => setInspectedDay(day.day)}
              onBlur={() => setInspectedDay(null)}
            >
              <span
                class={`mx-auto block w-full max-w-6 rounded-t bg-accent transition-opacity ${
                  readout?.day === day.day ? 'opacity-100' : 'opacity-55 group-hover:opacity-100'
                }`}
                style={{
                  height: day.tokens > 0 ? `max(2px, ${(day.tokens / highestTokens) * 100}%)` : '0',
                }}
              />
            </button>
          </li>
        ))}
      </ol>
      <div class="flex justify-between text-xs text-muted">
        <span>{days[0] ? dayLabel(days[0].day) : ''}</span>
        <span>Today</span>
      </div>
    </figure>
  );
}
