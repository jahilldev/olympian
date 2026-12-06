import type { CloudModel } from '../../model';
import { cloudPriceLine, contextLine } from '../../utility/model';
import { Icon } from '../Icon';

interface CloudModelRowProps {
  model: CloudModel;
  shortlisted: boolean;
  onToggle: () => void;
}

/** One cloud model with what it holds and charges, and the button that shortlists or drops it. */
export function CloudModelRow({ model, shortlisted, onToggle }: CloudModelRowProps) {
  return (
    <li class="flex items-center gap-2 py-2 pr-2 pl-4">
      <div class="min-w-0 flex-1">
        <p class="truncate text-[15px] font-medium">{model.name}</p>
        <p class="truncate text-xs text-muted">{model.id}</p>
        <p class="truncate text-sm text-muted">
          {contextLine(model)} · {cloudPriceLine(model)}
        </p>
      </div>
      <button
        type="button"
        class={`focus-ring flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition-colors ${
          shortlisted
            ? 'border-accent bg-accent/10 text-accent'
            : 'border-line text-muted hover:text-ink'
        }`}
        aria-pressed={shortlisted}
        aria-label={
          shortlisted ? `Take ${model.name} off the shortlist` : `Shortlist ${model.name}`
        }
        onClick={onToggle}
      >
        <Icon name={shortlisted ? 'check' : 'plus'} class="size-4" />
        {shortlisted ? 'Shortlisted' : 'Shortlist'}
      </button>
    </li>
  );
}
