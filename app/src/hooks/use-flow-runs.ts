import { useEffect, useState } from 'preact/hooks';
import type { Flow, FlowRun } from '../model';
import { listFlowRuns } from '../service';

/**
 * A flow's runs, newest first, and the one being looked at. The list is read again whenever the
 * flow's latest run moves on, which the flows' own polling notices; null while the first read
 * is out, and for a flow not saved yet.
 */
export function useFlowRuns(flow: Flow | null) {
  const [runs, setRuns] = useState<FlowRun[] | null>(null);
  const [chosenRunId, setChosenRunId] = useState<string | null>(null);
  const [reloads, setReloads] = useState(0);
  const flowId = flow?.id ?? null;
  const latestRun = flow?.latestRun ?? null;
  const latestRunMark = latestRun
    ? [
        latestRun.id,
        latestRun.status,
        ...latestRun.steps.map((step) => step.status),
        ...latestRun.handovers.map((handover) => handover.status),
      ].join(' ')
    : '';

  useEffect(() => {
    if (!flowId) {
      return;
    }

    let current = true;

    void listFlowRuns(flowId).then(({ data }) => {
      if (current && data) {
        setRuns(data);
      }
    });

    return () => {
      current = false;
    };
  }, [flowId, latestRunMark, reloads]);

  // A new run takes the view back from an older one that was being looked at.
  useEffect(() => setChosenRunId(null), [latestRun?.id]);

  return {
    runs,
    /** The run whose steps are shown: the one chosen from the list, else the latest. */
    shownRun: runs?.find((run) => run.id === chosenRunId) ?? latestRun,
    showRun: setChosenRunId,
    /** Reads the runs again, after one was changed from here. */
    reload: () => setReloads((count) => count + 1),
  };
}
