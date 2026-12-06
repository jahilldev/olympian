import { Icon } from '../Icon';

interface ModelRowProps {
  label: string;
  detail: string;
  /** A cloud model is marked, so it is never taken for one on this machine. */
  cloud: boolean;
  chosen: boolean;
  onChoose: () => void;
}

export function ModelRow({ label, detail, cloud, chosen, onChoose }: ModelRowProps) {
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
          <span class="block truncate text-[15px] font-medium">{label}</span>
          <span class="block truncate text-sm text-muted">{detail}</span>
        </span>
        {cloud && <Icon name="globe" class="size-4 shrink-0 text-muted" />}
      </button>
    </li>
  );
}
