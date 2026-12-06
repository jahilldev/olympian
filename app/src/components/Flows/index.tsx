import { Link } from 'wouter-preact';
import type { Flow, Job, Project } from '../../model';
import { newFlowAddress, triggerSummary } from '../../utility/flows';
import { FlowCard } from '../FlowCard';
import { Icon } from '../Icon';

interface FlowsProps {
  /** Null while the first load is out. */
  flows: Flow[] | null;
  jobs: Job[];
  /** Given on the overview, where each flow names its project; left out inside a project. */
  projects?: Project[];
  /** The project a new flow started here joins; null on the overview. */
  projectId: string | null;
  error: string | null;
  onRun: (flowId: string) => void;
  onStop: (flowId: string, runId: string) => void;
}

/** A list of flows with what each is doing now, and the way to a new one. */
export function Flows({ flows, jobs, projects, projectId, error, onRun, onStop }: FlowsProps) {
  return (
    <div class="flex flex-col gap-4">
      <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <p class="text-sm text-muted">
          Steps Achilles works through on its own, started by hand, from a chat, or by a task, a
          watch or another flow.
        </p>
        <Link
          href={newFlowAddress(projectId)}
          class="focus-ring flex shrink-0 items-center gap-1.5 self-start rounded-full bg-accent px-4 py-2 text-sm font-medium text-accent-ink sm:self-auto"
        >
          <Icon name="plus" class="size-4" />
          New flow
        </Link>
      </div>
      {error && <p class="text-sm text-danger">{error}</p>}
      {flows?.length === 0 && (
        <p class="rounded-xl border border-dashed border-line px-4 py-10 text-center text-sm text-muted">
          No flows yet. A flow is a few steps done one after another, with the result sent to you at
          the end.
        </p>
      )}
      <ul class="flex flex-col gap-2">
        {(flows ?? []).map((flow) => (
          <FlowCard
            key={flow.id}
            flow={flow}
            triggerLine={triggerSummary(flow.trigger, jobs)}
            projectName={projects?.find((project) => project.id === flow.projectId)?.name ?? null}
            onRun={() => onRun(flow.id)}
            onStop={(runId) => onStop(flow.id, runId)}
          />
        ))}
      </ul>
    </div>
  );
}
