interface InstructionsProposalProps {
  proposal: string;
  saving: boolean;
  onApprove: () => void;
  onDecline: () => void;
}

/** Instructions a chat proposes, in full: approving them replaces the ones the project has. */
export function InstructionsProposal(props: InstructionsProposalProps) {
  return (
    <section class="flex flex-col gap-3 rounded-xl border border-accent/50 bg-surface p-4">
      <p class="text-[15px] font-medium">A chat proposes new instructions</p>
      <p class="text-sm text-muted">
        Approving replaces all of the instructions below with these. No chat follows them until
        then.
      </p>
      <pre class="max-h-96 overflow-y-auto font-sans text-[15px] leading-relaxed break-words whitespace-pre-wrap">
        {props.proposal}
      </pre>
      <div class="flex items-center gap-2">
        <button
          type="button"
          class="focus-ring rounded-full bg-accent px-5 py-2 text-sm font-medium text-accent-ink disabled:opacity-40"
          disabled={props.saving}
          onClick={props.onApprove}
        >
          Approve
        </button>
        <button
          type="button"
          class="focus-ring rounded-full border border-line px-5 py-2 text-sm text-muted hover:text-ink disabled:opacity-40"
          disabled={props.saving}
          onClick={props.onDecline}
        >
          Decline
        </button>
      </div>
    </section>
  );
}
