import type { Draft } from '../../model';
import { Icon } from '../Icon';
import { Markdown } from '../Markdown';
import { DraftStep } from './DraftStep';

interface DraftBubbleProps {
  draft: Draft;
}

export function DraftBubble({ draft }: DraftBubbleProps) {
  const waiting = !draft.text && !draft.failure;

  return (
    <div class="flex flex-col gap-2" aria-live="polite">
      {draft.steps.length > 0 && (
        <ul class="flex flex-col gap-1">
          {draft.steps.map((step, index) => (
            <DraftStep key={index} step={step} />
          ))}
        </ul>
      )}
      {waiting && (
        <p class="flex items-center gap-2 text-sm text-muted">
          <span class="dot-pulse size-2 rounded-full bg-accent" />
          {draft.thinking ? 'Thinking' : 'Working'}
        </p>
      )}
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
