import {
  FLOW_ENDING_CHOICES,
  type Flow,
  type FlowEnding,
  type FlowHandoverEnding,
  type FlowResultEnding,
} from '../../model';
import { handoverEnding } from '../../utility/flows';
import { Icon } from '../Icon';

interface EndingCardProps {
  endings: FlowEnding[];
  /** The other flows the result can be handed to. */
  handoverFlows: Flow[];
  onToggle: (type: FlowResultEnding) => void;
  onHandover: (handover: FlowHandoverEnding | null) => void;
}

/**
 * What happens to the last step's reply: told to the phone, kept as a file, handed to another
 * flow to work from. With nothing chosen it is only kept with the run.
 */
export function EndingCard({ endings, handoverFlows, onToggle, onHandover }: EndingCardProps) {
  const handover = handoverEnding(endings);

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
      {(handoverFlows.length > 0 || handover) && (
        <div class="flex flex-col gap-2">
          <label class="flex flex-col gap-1.5 text-sm font-medium">
            <span class="flex items-center gap-1.5">
              <Icon name="flow" class="size-4 text-muted" />
              Start another flow
            </span>
            <select
              class="focus-ring w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-[15px] font-normal"
              value={handover?.flowId ?? ''}
              onChange={(event) =>
                onHandover(
                  event.currentTarget.value
                    ? {
                        type: 'flow',
                        flowId: event.currentTarget.value,
                        askFirst: handover?.askFirst ?? false,
                      }
                    : null,
                )
              }
            >
              <option value="">None</option>
              {handoverFlows.map((flow) => (
                <option key={flow.id} value={flow.id}>
                  {flow.name}
                </option>
              ))}
            </select>
          </label>
          {handover && (
            <label class="flex items-center gap-2.5 text-sm">
              <input
                type="checkbox"
                class="size-4 accent-accent"
                checked={handover.askFirst}
                onChange={(event) =>
                  onHandover({ ...handover, askFirst: event.currentTarget.checked })
                }
              />
              Ask me first
              <span class="text-xs text-muted">It waits for your go-ahead on the run.</span>
            </label>
          )}
        </div>
      )}
      <p class="text-xs text-muted">
        The last step's reply is the result. It is always kept with the run
        {handover ? ', and is what the other flow works from.' : '.'}
      </p>
    </section>
  );
}
