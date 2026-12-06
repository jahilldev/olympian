import type { FlowRun } from '../../model';
import { elapsed, runLine, runStanding } from '../../utility/flows';
import { costLine } from '../../utility/model';
import { FlowStanding } from '../FlowStanding';

interface RunHistoryProps {
  runs: FlowRun[];
  /** About what each run was charged by cloud models, by run; a local run is absent. */
  runCosts: Record<string, number>;
  /** What the runs of this month were charged in all; null when none was. */
  monthCost: number | null;
  shownRunId: string | null;
  onShow: (runId: string) => void;
}

/** A flow's runs, newest first. Choosing one shows how each step went in it. */
export function RunHistory(props: RunHistoryProps) {
  const { runs, runCosts, monthCost, shownRunId, onShow } = props;

  return (
    <section class="flex flex-col gap-3">
      <div class="flex items-baseline gap-3">
        <h2 class="flex-1 text-xs font-medium tracking-wide text-muted uppercase">Runs</h2>
        {monthCost !== null && (
          <p class="text-xs text-muted">About {costLine(monthCost)} this month</p>
        )}
      </div>
      {runs.length === 0 && <p class="text-sm text-muted">This flow has not run yet.</p>}
      <ul class="flex flex-col gap-1.5">
        {runs.map((run) => (
          <li key={run.id}>
            <button
              type="button"
              class={`focus-ring flex w-full items-center gap-2 rounded-xl border px-4 py-3 text-left text-sm transition-colors ${
                run.id === shownRunId ? 'border-accent/50 bg-surface' : 'border-line bg-surface'
              }`}
              aria-pressed={run.id === shownRunId}
              onClick={() => onShow(run.id)}
            >
              <FlowStanding standing={runStanding(run)} />
              <span class="min-w-0 flex-1 truncate">{runLine(run)}</span>
              <span class="shrink-0 text-xs text-muted tabular-nums">
                {run.id in runCosts && `${costLine(runCosts[run.id])} · `}
                {elapsed(run.startedAt, run.finishedAt)}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
