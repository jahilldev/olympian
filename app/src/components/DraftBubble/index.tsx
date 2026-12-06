import { DRAFT_STALL_MS, type ApprovalChoice, type Draft } from '../../model';
import { useModelActivity } from '../../hooks/use-model-activity';
import { useSettled } from '../../hooks/use-settled';
import { runningTool, workBlocks } from '../../utility/run';
import { sharedWaitingLine, stalledLine, waitingLine } from '../../utility/system';
import { Icon } from '../Icon';
import { WorkBlocks } from '../WorkLog/WorkBlocks';
import { ApprovalCard } from './ApprovalCard';

interface DraftBubbleProps {
  draft: Draft;
  /** What to say while nothing has happened yet: working, or loading the model. */
  waitingLabel: string;
  /** How many other chats are being answered now, by the same model. */
  otherChatsRunning: number;
  onAnswer: (choice: ApprovalChoice) => void;
}

/** The reply as it is written: each thing in the order it happens, at full size. */
export function DraftBubble(props: DraftBubbleProps) {
  const { draft, waitingLabel, otherChatsRunning, onAnswer } = props;
  const lastEntry = draft.entries.at(-1);
  const flowing = lastEntry?.kind === 'text' || lastEntry?.kind === 'thinking';
  // Words and thoughts move by themselves while they arrive. Once they stop without the reply
  // ending, the model is writing a tool's request, which shows nothing until it is whole.
  const stalled = useSettled(
    `${draft.entries.length}:${flowing ? lastEntry.text.length : 0}`,
    DRAFT_STALL_MS,
  );
  const idle = (!flowing || stalled) && !runningTool(draft.entries);
  const waiting = idle && !draft.failure && !draft.approval;
  const modelSpeed = useModelActivity(waiting);
  const waitingText = flowing
    ? stalledLine(modelSpeed)
    : waitingLine(modelSpeed, draft.entries.length === 0 ? waitingLabel : 'Working');

  return (
    <div class="flex flex-col gap-3" aria-live="polite">
      <WorkBlocks
        blocks={workBlocks(draft.entries)}
        live={!draft.failure}
        waiting={
          waiting
            ? {
                icon: modelSpeed?.generating && !flowing ? 'thought' : 'bolt',
                label: sharedWaitingLine(waitingText, otherChatsRunning),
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
