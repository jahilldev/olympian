import { APPROVAL_LABELS, type ApprovalChoice, type ApprovalRequest } from '../../model';
import { Icon } from '../Icon';

interface ApprovalCardProps {
  approval: ApprovalRequest;
  onAnswer: (choice: ApprovalChoice) => void;
}

export function ApprovalCard({ approval, onAnswer }: ApprovalCardProps) {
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
        {approval.choices.map((choice) => (
          <button
            key={choice}
            type="button"
            class={`focus-ring rounded-full px-4 py-1.5 text-sm font-medium ${
              choice === 'once'
                ? 'bg-accent text-accent-ink'
                : 'border border-line text-ink transition-colors hover:border-accent/50'
            }`}
            onClick={() => onAnswer(choice)}
          >
            {APPROVAL_LABELS[choice]}
          </button>
        ))}
      </div>
    </section>
  );
}
