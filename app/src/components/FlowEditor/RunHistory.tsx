import type { FlowRun } from '../../model';
import { elapsed, runLine, runStanding } from '../../utility/flows';
import { FlowStanding } from '../FlowStanding';

interface RunHistoryProps {
  runs: FlowRun[];
  shownRunId: string | null;
  onShow: (runId: string) => void;
}

/** A flow's runs, newest first. Choosing one shows how each step went in it. */
export function RunHistory({ runs, shownRunId, onShow }: RunHistoryProps) {
  return (
    <section class="flex flex-col gap-3">
      <h2 class="text-xs font-medium tracking-wide text-muted uppercase">Runs</h2>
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
                {elapsed(run.startedAt, run.finishedAt)}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
