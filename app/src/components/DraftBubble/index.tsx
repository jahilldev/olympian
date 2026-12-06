import type { ApprovalChoice, Draft } from '../../model';
import { useModelActivity } from '../../hooks/use-model-activity';
import { runningTool, workBlocks } from '../../utility/run';
import { waitingLine } from '../../utility/system';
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
  // Between steps nothing on screen is moving, so a last step says the run is still going. A
  // thought being written moves by itself.
  const idle =
    lastEntry?.kind !== 'text' && lastEntry?.kind !== 'thinking' && !runningTool(draft.entries);
  const waiting = idle && !draft.failure && !draft.approval;
  const modelSpeed = useModelActivity(waiting);

  return (
    <div class="flex flex-col gap-3" aria-live="polite">
      <WorkBlocks
        blocks={workBlocks(draft.entries)}
        live={!draft.failure}
        waiting={
          waiting
            ? {
                icon: modelSpeed?.generating ? 'thought' : 'bolt',
                label: waitingLine(
                  modelSpeed,
                  draft.entries.length === 0 ? waitingLabel : 'Working',
                ),
              }
            : null
        }
      />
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
