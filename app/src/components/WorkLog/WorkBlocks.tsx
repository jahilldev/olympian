import type { WorkBlock } from '../../model';
import { Markdown } from '../Markdown';
import { WorkEntryRow } from './WorkEntryRow';

interface WorkBlocksProps {
  blocks: WorkBlock[];
}

/** A reply's work in the order it happened: what it wrote on the way, and the steps between. */
export function WorkBlocks({ blocks }: WorkBlocksProps) {
  return (
    <>
      {blocks.map((block, index) =>
        block.kind === 'text' ? (
          <Markdown key={index} text={block.text} />
        ) : (
          <ol
            key={index}
            class="flex flex-col gap-1.5 rounded-xl border border-line bg-surface/60 px-3 py-2.5 text-[13px] text-muted"
          >
            {block.steps.map((step, stepIndex) => (
              <WorkEntryRow key={stepIndex} entry={step} />
            ))}
          </ol>
        ),
      )}
    </>
  );
}
