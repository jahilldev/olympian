import type { Step } from '../../model';
import { toolLabel } from '../../utility/run';
import { Icon } from '../Icon';

interface DraftStepProps {
  step: Step;
}

export function DraftStep({ step }: DraftStepProps) {
  return (
    <li class="flex items-center gap-2 text-xs text-muted">
      <span class="grid size-4 shrink-0 place-items-center">
        {step.status === 'started' && <span class="dot-pulse size-1.5 rounded-full bg-accent" />}
        {step.status === 'completed' && <Icon name="check" class="size-3.5 text-ok" />}
        {step.status === 'failed' && <Icon name="close" class="size-3.5 text-danger" />}
      </span>
      <span class="shrink-0 font-medium text-ink/80">{toolLabel(step.name)}</span>
      {step.preview && <span class="truncate">{step.preview}</span>}
    </li>
  );
}
