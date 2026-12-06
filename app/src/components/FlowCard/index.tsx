import { Link } from 'wouter-preact';
import type { Flow } from '../../model';
import { flowActivity, flowAddress, isUnfinished } from '../../utility/flows';
import { FlowStanding } from '../FlowStanding';
import { Icon } from '../Icon';

interface FlowCardProps {
  flow: Flow;
  /** What starts it, in a line. */
  triggerLine: string;
  /** The name of its project, when it is shown outside one. */
  projectName: string | null;
  onRun: () => void;
  onStop: (runId: string) => void;
}

export function FlowCard({ flow, triggerLine, projectName, onRun, onStop }: FlowCardProps) {
  const activity = flowActivity(flow);
  const unfinishedRun = isUnfinished(flow.latestRun) ? flow.latestRun : null;

  return (
    <li class="flex items-center gap-2 rounded-xl border border-line bg-surface p-2 pl-4">
      <Link href={flowAddress(flow.id)} class="focus-ring min-w-0 flex-1 rounded-md py-1.5">
        <p class="flex items-center gap-2 text-[15px] font-medium">
          <span class="truncate">{flow.name}</span>
          {activity.standing !== 'idle' && <FlowStanding standing={activity.standing} />}
        </p>
        <p class="truncate text-sm text-muted">
          {projectName && `${projectName} · `}
          {activity.line}
        </p>
        <p class="truncate text-xs text-muted">
          {triggerLine} · {flow.steps.length === 1 ? '1 step' : `${flow.steps.length} steps`}
        </p>
      </Link>
      {unfinishedRun ? (
        <button
          type="button"
          class="focus-ring rounded-lg p-2.5 text-danger"
          aria-label={`Stop ${flow.name}`}
          onClick={() => onStop(unfinishedRun.id)}
        >
          <Icon name="stop" class="size-[18px]" />
        </button>
      ) : (
        <button
          type="button"
          class="focus-ring rounded-lg p-2.5 text-muted hover:text-ink"
          aria-label={`Run ${flow.name} now`}
          onClick={onRun}
        >
          <Icon name="play" class="size-[18px]" />
        </button>
      )}
    </li>
  );
}
