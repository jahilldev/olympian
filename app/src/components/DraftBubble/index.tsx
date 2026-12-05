import type { ApprovalChoice, Draft } from '../../model';
import { runningTool, workBlocks } from '../../utility/run';
import { Icon } from '../Icon';
import { WorkBlocks } from '../WorkLog/WorkBlocks';
import { ApprovalCard } from './ApprovalCard';

interface DraftBubbleProps {
  draft: Draft;
  /** What to say while nothing has happened yet: working, or loading the model. */
  waitingLabel: string;
  onAnswer: (choice: ApprovalChoice) => void;
}

/** The reply as it is written: each thing in the order it happens, at full size. */
export function DraftBubble({ draft, waitingLabel, onAnswer }: DraftBubbleProps) {
  const lastEntry = draft.entries.at(-1);
  // Between steps nothing on screen is moving, so the line below says the run is still going.
  const idle = lastEntry?.kind !== 'text' && !runningTool(draft.entries);
  const waiting = idle && !draft.failure && !draft.approval;

  return (
    <div class="flex flex-col gap-3" aria-live="polite">
      <WorkBlocks blocks={workBlocks(draft.entries)} />
      {waiting && (
        <p class="flex items-center gap-2 text-sm text-muted">
          <span class="dot-pulse size-2 rounded-full bg-accent" />
          {draft.entries.length === 0 ? waitingLabel : 'Working'}
        </p>
      )}
      {draft.approval && <ApprovalCard approval={draft.approval} onAnswer={onAnswer} />}
      {draft.failure && (
        <p class="flex items-center gap-2 text-sm text-danger">
          <Icon name="alert" class="size-4" />
          {draft.failure}
        </p>
      )}
    </div>
  );
}
