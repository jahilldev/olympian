import type { StepStatus } from '../../model';
import { Icon } from '../Icon';
import type { IconName } from '../Icon/paths';

interface StepBadgeProps {
  icon: IconName;
  status: StepStatus;
}

const STATUS_CLASS: Record<StepStatus, string> = {
  started: 'border-accent/60 text-accent',
  completed: 'border-line text-muted',
  failed: 'border-danger/50 text-danger',
};

/** The round picture at the head of a step; it ripples while the step is going. */
export function StepBadge({ icon, status }: StepBadgeProps) {
  return (
    <span
      class={`relative z-10 grid size-7 shrink-0 place-items-center rounded-full border bg-surface ${STATUS_CLASS[status]}`}
    >
      {status === 'started' && (
        <span class="absolute inset-0 animate-ping rounded-full border border-accent opacity-40" />
      )}
      <Icon name={icon} class="size-3.5" />
    </span>
  );
}
