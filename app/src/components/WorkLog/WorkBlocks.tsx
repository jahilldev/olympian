import type { WaitingStep as Waiting, WorkBlock } from '../../model';
import { stepGroups } from '../../utility/run';
import { Markdown } from '../Markdown';
import { ThoughtBubble } from './ThoughtBubble';
import { ToolGroupRow } from './ToolGroupRow';
import { WaitingStep } from './WaitingStep';

interface WorkBlocksProps {
  blocks: WorkBlock[];
  /** Whether the reply is still being written, so its last thought is one being thought now. */
  live?: boolean;
  /** What the reply is doing while nothing new has arrived; null when something is. */
  waiting?: Waiting | null;
}

/** A reply's work in the order it happened: what it wrote on the way, and the steps between. */
export function WorkBlocks({ blocks, live = false, waiting = null }: WorkBlocksProps) {
  const endsWithSteps = blocks.at(-1)?.kind === 'steps';

  return (
    <>
      {blocks.map((block, blockIndex) => {
        if (block.kind === 'text') {
          return (
            <Markdown
              key={blockIndex}
              text={block.text}
              flowing={live && blockIndex === blocks.length - 1}
            />
          );
        }

        const groups = stepGroups(block.steps);

        return (
          <ol key={blockIndex} class="flex flex-col">
            {groups.map((group, groupIndex) =>
              group.kind === 'thinking' ? (
                <ThoughtBubble
                  key={groupIndex}
                  text={group.text}
                  live={
                    live && blockIndex === blocks.length - 1 && groupIndex === groups.length - 1
                  }
                />
              ) : (
                <ToolGroupRow key={groupIndex} group={group} />
              ),
            )}
            {waiting && blockIndex === blocks.length - 1 && <WaitingStep waiting={waiting} />}
          </ol>
        );
      })}
      {waiting && !endsWithSteps && (
        <ol class="flex flex-col">
          <WaitingStep waiting={waiting} />
        </ol>
      )}
    </>
  );
}
