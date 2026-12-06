import { Link } from 'wouter-preact';
import type { FlowRun } from '../../model';
import { awaitsGoAhead, elapsed, isUnfinished, runLine, runStanding } from '../../utility/flows';
import { FileChips } from '../FileChips';
import { FlowStanding } from '../FlowStanding';
import { Icon } from '../Icon';
import { HandoverRow } from './HandoverRow';

interface RunBannerProps {
  run: FlowRun;
  onStop: () => void;
  /** Answers the go-ahead a finished run is waiting for, to start the flow it hands to. */
  onAnswerHandover: (targetFlowId: string, start: boolean) => void;
}

const ACTION_CLASS =
  'focus-ring flex items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 py-2 text-sm font-medium transition-colors hover:border-accent/50';

/** The run whose steps are shown: where it is, the way into its chat, and Stop while it runs. */
export function RunBanner({ run, onStop, onAnswerHandover }: RunBannerProps) {
  const unfinished = isUnfinished(run);
  const highlighted = unfinished || awaitsGoAhead(run);

  return (
    <section
      class={`flex flex-col gap-3 rounded-2xl border p-4 ${
        highlighted ? 'border-accent/40 bg-accent/10' : 'border-line bg-raised'
      }`}
      aria-live="polite"
    >
      <div class="flex items-center gap-2">
        <FlowStanding standing={runStanding(run)} />
        <p class="min-w-0 flex-1 truncate text-sm font-medium">{runLine(run)}</p>
        <p class="shrink-0 text-xs text-muted tabular-nums">
          {elapsed(run.startedAt, run.finishedAt)}
        </p>
      </div>
      {run.error && run.status === 'failed' && <p class="text-sm text-danger">{run.error}</p>}
      {run.endedEarly && <p class="text-sm text-muted">{run.endedEarly}</p>}
      <FileChips files={run.files} />
      {run.handovers.map((handover) => (
        <HandoverRow
          key={handover.flowId}
          handover={handover}
          onAnswer={(start) => onAnswerHandover(handover.flowId, start)}
        />
      ))}
      <div class="flex flex-wrap items-center gap-2">
        {run.sessionId && (
          <Link href={`/chat/${run.sessionId}`} class={ACTION_CLASS}>
            <Icon name={unfinished ? 'eye' : 'chat'} class="size-4 text-muted" />
            {unfinished ? 'Watch live' : 'Open its chat'}
          </Link>
        )}
        {unfinished && (
          <button type="button" class={`${ACTION_CLASS} text-danger`} onClick={onStop}>
            <Icon name="stop" class="size-4" />
            Stop
          </button>
        )}
        <p class="ml-auto flex min-w-0 items-center gap-1 text-xs text-muted">
          <Icon name="bolt" class="size-3.5 shrink-0" />
          <span class="truncate">{run.startedBy}</span>
        </p>
      </div>
    </section>
  );
}
