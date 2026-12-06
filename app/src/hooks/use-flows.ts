import { useCallback, useEffect, useState } from 'preact/hooks';
import {
  FLOWS_ACTIVE_POLL_INTERVAL_MS,
  FLOWS_POLL_INTERVAL_MS,
  type Flow,
  type FlowChanges,
  type FlowInput,
} from '../model';
import {
  answerFlowHandover,
  createFlow,
  deleteFlow,
  errorMessage,
  listFlows,
  runFlow,
  stopFlowRun,
  updateFlow,
} from '../service';
import { isUnfinished } from '../utility/flows';

/** The flows, each with its latest run, and every change that can be made to one. */
export function useFlows() {
  const [flows, setFlows] = useState<Flow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const active = (flows ?? []).some((flow) => isUnfinished(flow.latestRun));

  const refresh = useCallback(async () => {
    const { data, error: listError } = await listFlows().catch((reason: unknown) => ({
      data: undefined,
      error: reason,
    }));

    if (data) {
      setFlows(data);
      setError(null);
    } else {
      setError(errorMessage(listError));
    }
  }, []);

  useEffect(() => {
    void refresh();

    const timer = setInterval(
      refresh,
      active ? FLOWS_ACTIVE_POLL_INTERVAL_MS : FLOWS_POLL_INTERVAL_MS,
    );

    return () => clearInterval(timer);
  }, [refresh, active]);

  /** Runs one change, then reloads the list; resolves true when the change was accepted. */
  const change = useCallback(
    async (request: () => Promise<{ error?: unknown }>): Promise<boolean> => {
      const { error: changeError } = await request();

      if (changeError) {
        setError(errorMessage(changeError));

        return false;
      }

      await refresh();

      return true;
    },
    [refresh],
  );

  /** Saves a new flow; resolves its id, or null when it was refused. */
  const create = useCallback(
    async (flow: FlowInput): Promise<string | null> => {
      const { data, error: createError } = await createFlow(flow);

      if (!data) {
        setError(errorMessage(createError));

        return null;
      }

      await refresh();

      return data.id;
    },
    [refresh],
  );

  return {
    flows,
    error,
    create,
    update: (flowId: string, changes: FlowChanges) => change(() => updateFlow(flowId, changes)),
    remove: (flowId: string) => change(() => deleteFlow(flowId)),
    run: (flowId: string) => change(() => runFlow(flowId)),
    stop: (flowId: string, runId: string) => change(() => stopFlowRun(flowId, runId)),
    /** Starts the flow a finished run is waiting to hand to, or leaves it. */
    answerHandover: (
      handover: { flowId: string; runId: string; targetFlowId: string },
      start: boolean,
    ) => change(() => answerFlowHandover(handover, start)),
  };
}
