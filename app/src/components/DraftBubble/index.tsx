import type { ApprovalChoice, Draft } from '../../model';
import { Icon } from '../Icon';
import { Markdown } from '../Markdown';
import { ApprovalCard } from './ApprovalCard';
import { DraftStep } from './DraftStep';

interface DraftBubbleProps {
  draft: Draft;
  /** What to say while nothing has been written yet: working, or loading the model. */
  waitingLabel: string;
  onAnswer: (choice: ApprovalChoice) => void;
}

export function DraftBubble({ draft, waitingLabel, onAnswer }: DraftBubbleProps) {
  const waiting = !draft.text && !draft.failure && !draft.approval;

  return (
    <div class="flex flex-col gap-2" aria-live="polite">
      {draft.steps.length > 0 && (
        <ul class="flex flex-col gap-1">
          {draft.steps.map((step, index) => (
            <DraftStep key={index} step={step} />
          ))}
        </ul>
      )}
      {draft.thinking && (
        <details class="group text-xs text-muted">
          <summary class="focus-ring flex cursor-pointer list-none items-center gap-1 rounded-md py-0.5 hover:text-ink [&::-webkit-details-marker]:hidden">
            <Icon name="chevron" class="size-3 transition-transform group-open:rotate-90" />
            Thinking
          </summary>
          <p class="mt-1.5 ml-1.5 border-l border-line pl-3 leading-relaxed whitespace-pre-wrap">
            {draft.thinking}
          </p>
        </details>
      )}
      {waiting && (
        <p class="flex items-center gap-2 text-sm text-muted">
          <span class="dot-pulse size-2 rounded-full bg-accent" />
          {draft.steps.length > 0 || draft.thinking ? 'Working' : waitingLabel}
        </p>
      )}
      {draft.approval && <ApprovalCard approval={draft.approval} onAnswer={onAnswer} />}
      {draft.text && <Markdown text={draft.text} />}
      {draft.failure && (
        <p class="flex items-center gap-2 text-sm text-danger">
          <Icon name="alert" class="size-4" />
          {draft.failure}
        </p>
      )}
    </div>
  );
}
