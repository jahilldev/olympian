import { FLOW_ENDING_CHOICES, type FlowEnding } from '../../model';
import { Icon } from '../Icon';

interface EndingCardProps {
  endings: FlowEnding[];
  onToggle: (type: FlowEnding['type']) => void;
}

/** What happens to the last step's reply. With nothing chosen it is only kept with the run. */
export function EndingCard({ endings, onToggle }: EndingCardProps) {
  return (
    <section class="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4">
      <h3 class="flex items-center gap-2 text-xs font-medium tracking-wide text-muted uppercase">
        <Icon name="check" class="size-4 text-accent" />
        Then
      </h3>
      <div class="flex flex-wrap gap-1.5">
        {FLOW_ENDING_CHOICES.map(({ type, label, icon }) => {
          const chosen = endings.some((ending) => ending.type === type);

          return (
            <button
              key={type}
              type="button"
              class={`focus-ring flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm transition-colors ${
                chosen
                  ? 'border-accent bg-accent/10 text-accent'
                  : 'border-line text-muted hover:text-ink'
              }`}
              aria-pressed={chosen}
              onClick={() => onToggle(type)}
            >
              <Icon name={icon} class="size-4" />
              {label}
            </button>
          );
        })}
      </div>
      <p class="text-xs text-muted">
        The last step's reply is the result. It is always kept with the run.
      </p>
    </section>
  );
}
