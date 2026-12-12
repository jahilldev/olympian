import { useState } from 'preact/hooks';
import { Icon } from '../Icon';

interface ProposalCardProps {
  projectName: string;
  proposal: string;
  saving: boolean;
  error: string | null;
  onApprove: () => void;
  onDecline: () => void;
}

/** Instructions this chat proposed for its project, answered where they were asked for. */
export function ProposalCard(props: ProposalCardProps) {
  const [reviewing, setReviewing] = useState(false);

  return (
    <section
      class="flex flex-col gap-3 rounded-xl border border-accent/50 bg-surface p-4"
      aria-label="Instructions to approve"
    >
      <div class="flex items-start gap-3">
        <Icon name="shield" class="mt-0.5 size-5 shrink-0 text-accent" />
        <div class="min-w-0 flex-1">
          <p class="text-[15px] font-medium">New instructions for {props.projectName}</p>
          <p class="text-sm text-muted">
            Approving replaces the project's instructions with these. No chat follows them until
            then.
          </p>
        </div>
      </div>
      <pre
        class={`rounded-lg bg-raised px-3 py-2 font-sans text-sm leading-relaxed break-words whitespace-pre-wrap ${
          reviewing ? 'max-h-[60vh] overflow-y-auto' : 'line-clamp-4'
        }`}
      >
        {props.proposal}
      </pre>
      {props.error && <p class="text-sm text-danger">{props.error}</p>}
      <div class="flex flex-wrap gap-2">
        <button
          type="button"
          class="focus-ring rounded-full bg-accent px-5 py-1.5 text-sm font-medium text-accent-ink disabled:opacity-40"
          disabled={props.saving}
          onClick={props.onApprove}
        >
          Approve
        </button>
        <button
          type="button"
          class="focus-ring rounded-full border border-line px-5 py-1.5 text-sm font-medium text-ink transition-colors hover:border-accent/50 disabled:opacity-40"
          disabled={props.saving}
          onClick={props.onDecline}
        >
          Decline
        </button>
        <button
          type="button"
          class="focus-ring rounded-full px-4 py-1.5 text-sm text-muted hover:text-ink"
          aria-expanded={reviewing}
          onClick={() => setReviewing(!reviewing)}
        >
          {reviewing ? 'Show less' : 'Review in full'}
        </button>
      </div>
    </section>
  );
}
