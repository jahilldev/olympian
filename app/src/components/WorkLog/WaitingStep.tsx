import type { WaitingStep as Waiting } from '../../model';
import { StepBadge } from './StepBadge';

interface WaitingStepProps {
  waiting: Waiting;
}

/** The step a reply is on while nothing new has arrived: last in the list, joined to the one before. */
export function WaitingStep({ waiting }: WaitingStepProps) {
  return (
    <li class="flex items-center gap-3 text-[13px] font-medium text-ink">
      <StepBadge icon={waiting.icon} status="started" />
      {waiting.label}
    </li>
  );
}
