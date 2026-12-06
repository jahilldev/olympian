import { FLOW_STANDING_LABELS, type FlowStanding as Standing } from '../../model';

interface FlowStandingProps {
  standing: Standing;
}

const STANDING_CLASS: Record<Standing, string> = {
  idle: 'bg-raised text-muted',
  waiting: 'bg-raised text-muted',
  running: 'bg-accent/15 text-accent',
  asking: 'bg-danger/15 text-danger',
  done: 'bg-ok/15 text-ok',
  failed: 'bg-danger/15 text-danger',
};

/** How a flow, a run or a step stands, as a small coloured mark; it pulses while running. */
export function FlowStanding({ standing }: FlowStandingProps) {
  return (
    <span
      class={`flex shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium ${STANDING_CLASS[standing]}`}
    >
      {standing === 'running' && <span class="dot-pulse size-1.5 rounded-full bg-accent" />}
      {FLOW_STANDING_LABELS[standing]}
    </span>
  );
}
