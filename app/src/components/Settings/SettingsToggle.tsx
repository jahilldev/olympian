import { Icon } from '../Icon';
import type { IconName } from '../Icon/paths';
import { Switch } from '../Switch';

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
      <Switch label={title} on={on} disabled={disabled} onToggle={onToggle} />
    </section>
  );
}
