import type { ModelOverview } from '../../model';
import { modelState } from '../../utility/model';
import { Icon } from '../Icon';

interface ModelRowProps {
  model: ModelOverview['models'][number];
  isDefault: boolean;
  chosen: boolean;
  onChoose: () => void;
}

export function ModelRow({ model, isDefault, chosen, onChoose }: ModelRowProps) {
  return (
    <li>
      <button
        type="button"
        role="radio"
        aria-checked={chosen}
        class="focus-ring flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-raised"
        onClick={onChoose}
      >
        <span
          class={`grid size-5 shrink-0 place-items-center rounded-full border ${
            chosen ? 'border-accent bg-accent text-accent-ink' : 'border-line'
          }`}
        >
          {chosen && <Icon name="check" class="size-3" />}
        </span>
        <span class="min-w-0 flex-1">
          <span class="block truncate text-[15px] font-medium">{model.id}</span>
          <span class="block text-sm text-muted">
            {modelState(model)}
            {isDefault && ' · Default'}
          </span>
        </span>
      </button>
    </li>
  );
}
