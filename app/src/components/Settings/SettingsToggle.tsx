import { Icon } from '../Icon';
import type { IconName } from '../Icon/paths';

interface SettingsToggleProps {
  icon: IconName;
  title: string;
  description: string;
  on: boolean;
  disabled?: boolean;
  onToggle: () => void;
}

export function SettingsToggle(props: SettingsToggleProps) {
  const { icon, title, description, on, disabled, onToggle } = props;

  return (
    <section class="flex items-center gap-4 rounded-xl border border-line bg-surface p-4">
      <Icon name={icon} class="size-5 shrink-0 text-muted" />
      <div class="min-w-0 flex-1">
        <p class="text-[15px] font-medium">{title}</p>
        <p class="text-sm text-muted">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={title}
        disabled={disabled}
        class={`focus-ring relative h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-40 ${
          on ? 'bg-accent' : 'bg-line'
        }`}
        onClick={onToggle}
      >
        <span
          class={`absolute top-1 left-1 size-5 rounded-full bg-white shadow transition-transform ${
            on ? 'translate-x-5' : ''
          }`}
        />
      </button>
    </section>
  );
}
