import { Link } from 'wouter-preact';
import type { FlowHandover } from '../../model';
import { flowAddress, handoverLine } from '../../utility/flows';
import { Icon } from '../Icon';

interface HandoverRowProps {
  handover: FlowHandover;
  /** Starts the flow that is waiting, or leaves it. */
  onAnswer: (start: boolean) => void;
}

const ANSWER_CLASS = 'focus-ring rounded-full px-3.5 py-1.5 text-sm font-medium';

/** How handing a result to another flow went: a way to it, or the go-ahead it is waiting for. */
export function HandoverRow({ handover, onAnswer }: HandoverRowProps) {
  return (
    <div class="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-surface px-3.5 py-2.5">
      <Icon name="flow" class="size-4 shrink-0 text-muted" />
      <p class="min-w-0 flex-1 text-sm">{handoverLine(handover)}</p>
      {handover.status === 'asking' && (
        <>
          <button
            type="button"
            class={`${ANSWER_CLASS} border border-line text-muted hover:text-ink`}
            onClick={() => onAnswer(false)}
          >
            Skip
          </button>
          <button
            type="button"
            class={`${ANSWER_CLASS} bg-accent text-accent-ink`}
            onClick={() => onAnswer(true)}
          >
            Go ahead
          </button>
        </>
      )}
      {handover.status === 'started' && (
        <Link
          href={flowAddress(handover.flowId)}
          class="focus-ring shrink-0 rounded-full px-2 py-1 text-sm font-medium text-accent"
        >
          Open
        </Link>
      )}
    </div>
  );
}
