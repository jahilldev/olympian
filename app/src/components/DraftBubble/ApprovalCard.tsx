import { useState } from 'preact/hooks';
import type { ApprovalChoice, ApprovalRequest } from '../../model';
import { approvalChoice } from '../../utility/approval';
import { Icon } from '../Icon';

interface ApprovalCardProps {
  approval: ApprovalRequest;
  onAnswer: (choice: ApprovalChoice) => void;
}

export function ApprovalCard({ approval, onAnswer }: ApprovalCardProps) {
  const [forChat, setForChat] = useState(false);

  return (
    <section
      class="flex flex-col gap-3 rounded-xl border border-accent/50 bg-surface p-4"
      aria-label="Permission needed"
    >
      <div class="flex items-start gap-3">
        <Icon name="shield" class="mt-0.5 size-5 shrink-0 text-accent" />
        <div class="min-w-0 flex-1">
          <p class="text-[15px] font-medium">Achilles needs your permission</p>
          <p class="text-sm text-muted">{approval.description}</p>
        </div>
      </div>
      {approval.command && (
        <pre class="overflow-x-auto rounded-lg bg-raised px-3 py-2 font-mono text-xs leading-relaxed whitespace-pre-wrap">
          {approval.command}
        </pre>
      )}
      <div class="flex flex-wrap gap-2">
        <button
          type="button"
          class="focus-ring rounded-full bg-accent px-5 py-1.5 text-sm font-medium text-accent-ink"
          onClick={() => onAnswer(approvalChoice(true, forChat, approval.choices))}
        >
          Approve
        </button>
        <button
          type="button"
          class="focus-ring rounded-full border border-line px-5 py-1.5 text-sm font-medium text-ink transition-colors hover:border-accent/50"
          onClick={() => onAnswer(approvalChoice(false, forChat, approval.choices))}
        >
          Deny
        </button>
      </div>
      {approval.choices.includes('session') && (
        <label class="flex items-center gap-2.5 text-sm text-muted">
          <input
            type="checkbox"
            class="size-4 accent-accent"
            checked={forChat}
            onChange={(event) => setForChat(event.currentTarget.checked)}
          />
          Don’t ask again for requests like this in this chat
        </label>
      )}
    </section>
  );
}
