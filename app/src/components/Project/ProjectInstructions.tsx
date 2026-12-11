import { PROJECT_INSTRUCTIONS_MAX_LENGTH } from '../../model';
import { InstructionsProposal } from './InstructionsProposal';

interface ProjectInstructionsProps {
  instructions: string;
  /** What a chat would have them be, when one waits to be approved. */
  proposal: string | null;
  unsaved: boolean;
  saving: boolean;
  onInstructions: (instructions: string) => void;
  onSave: () => void;
  onApprove: (proposal: string) => void;
  onDecline: () => void;
}

/** What everything that works in the project is told. */
export function ProjectInstructions(props: ProjectInstructionsProps) {
  const { instructions, proposal, unsaved, saving } = props;

  return (
    <div class="flex flex-col gap-3">
      {proposal && (
        <InstructionsProposal
          proposal={proposal}
          saving={saving}
          onApprove={() => props.onApprove(proposal)}
          onDecline={props.onDecline}
        />
      )}
      <p class="text-sm text-muted">
        What every chat, flow and scheduled task in this project is told: what it is for, what to
        assume, how you want the work done. A change applies from the next message.
      </p>
      <textarea
        class="focus-ring min-h-[14rem] w-full resize-y rounded-xl border border-line bg-surface px-4 py-3 text-[15px] leading-relaxed"
        maxLength={PROJECT_INSTRUCTIONS_MAX_LENGTH}
        aria-label="Instructions"
        placeholder="For example: This is the kitchen refit. Prices in pounds, including VAT. Keep quotes as PDFs in the quotes folder."
        value={instructions}
        onInput={(event) => props.onInstructions(event.currentTarget.value)}
      />
      <div class="flex items-center gap-3">
        <button
          type="button"
          class="focus-ring rounded-full bg-accent px-5 py-2 text-sm font-medium text-accent-ink transition-opacity disabled:opacity-40"
          disabled={!unsaved || saving}
          onClick={props.onSave}
        >
          Save
        </button>
        <span class="ml-auto text-xs text-muted tabular-nums">
          {instructions.length} / {PROJECT_INSTRUCTIONS_MAX_LENGTH}
        </span>
      </div>
    </div>
  );
}
