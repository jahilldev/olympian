import type {
  Flow,
  FlowActivity,
  FlowEnding,
  FlowHandover,
  FlowHandoverEnding,
  FlowInput,
  FlowRun,
  FlowRunStep,
  FlowStanding,
  FlowStep,
  FlowTrigger,
  FlowTriggerType,
  Job,
  Session,
  StepMove,
} from '../model';
import { REPOSITORY_PATTERN } from '../model';
import { dateTime } from './time';

export function flowAddress(flowId: string): string {
  return `/flows/${encodeURIComponent(flowId)}`;
}

/** The address that starts a new flow, in a project when one is given. */
export function newFlowAddress(projectId: string | null): string {
  return projectId ? `/flows/new?project=${encodeURIComponent(projectId)}` : '/flows/new';
}

export function newStep(): FlowStep {
  return {
    id: crypto.randomUUID().slice(0, 8),
    name: '',
    prompt: '',
    mode: 'thorough',
    model: null,
    fallbackModel: null,
    continueIf: null,
  };
}

/** A flow not yet written: started by hand, one empty step, and a notification at the end. */
export function emptyFlow(projectId: string | null): FlowInput {
  return {
    name: '',
    projectId,
    trigger: { type: 'manual' },
    steps: [newStep()],
    endings: [{ type: 'notify' }],
  };
}

/** What can be edited of a flow that is saved. */
export function flowInput(flow: Flow): FlowInput {
  return {
    name: flow.name,
    projectId: flow.projectId,
    trigger: flow.trigger,
    steps: flow.steps,
    endings: flow.endings,
  };
}

/**
 * The trigger a flow has once a way of starting it is picked. Picking the way it already starts
 * keeps what was set; any other begins empty, with the first task there is for one a task starts.
 */
export function triggerOfType(
  type: FlowTriggerType,
  current: FlowTrigger,
  defaults: { jobId: string | null; hookKey: string },
): FlowTrigger {
  if (type === current.type) {
    return current;
  }

  if (type === 'job') {
    return defaults.jobId === null ? current : { type, jobId: defaults.jobId };
  }

  if (type === 'release') {
    return { type, repository: '' };
  }

  if (type === 'hook') {
    return { type, key: defaults.hookKey };
  }

  return { type };
}

/** The address a program calls to start a flow, on the server the app was opened from. */
export function hookAddress(origin: string, key: string): string {
  return `${origin}/api/flows/hooks/${key}`;
}

/** Whether a flow has everything the server asks for before it is saved. */
export function isCompleteFlow(flow: FlowInput): boolean {
  return (
    flow.name.trim() !== '' &&
    (flow.trigger.type !== 'release' || REPOSITORY_PATTERN.test(flow.trigger.repository.trim())) &&
    flow.steps.length > 0 &&
    flow.steps.every((step) => step.name.trim() !== '' && step.prompt.trim() !== '')
  );
}

/** The steps with a new, empty one after the given place; -1 puts it first. */
export function withStepAdded(steps: FlowStep[], afterIndex: number, step: FlowStep): FlowStep[] {
  return [...steps.slice(0, afterIndex + 1), step, ...steps.slice(afterIndex + 1)];
}

/** The steps with one moved a place; as they were when it is already at that end. */
export function withStepMoved(steps: FlowStep[], stepId: string, move: StepMove): FlowStep[] {
  const fromIndex = steps.findIndex((step) => step.id === stepId);
  const toIndex = move === 'earlier' ? fromIndex - 1 : fromIndex + 1;

  if (fromIndex === -1 || toIndex < 0 || toIndex >= steps.length) {
    return steps;
  }

  const movedSteps = [...steps];

  [movedSteps[fromIndex], movedSteps[toIndex]] = [movedSteps[toIndex], movedSteps[fromIndex]];

  return movedSteps;
}

/** What starts a flow, in a line: by hand, a watch changing, a task finishing, a release or a call. */
export function triggerSummary(trigger: FlowTrigger, jobs: Job[]): string {
  if (trigger.type === 'manual') {
    return 'Started by hand';
  }

  if (trigger.type === 'release') {
    return `When ${trigger.repository || 'a repository'} publishes a release`;
  }

  if (trigger.type === 'hook') {
    return 'When its address is called';
  }

  const job = jobs.find((candidate) => candidate.id === trigger.jobId);

  if (!job) {
    return 'Its task or watch is gone';
  }

  return job.watch === null ? `After “${job.name}” runs` : `When “${job.name}” changes`;
}

export function isUnfinished(run: FlowRun | null): run is FlowRun {
  return run?.status === 'queued' || run?.status === 'running';
}

/** Where a run has got to: "Step 2 of 3 · Shortlist". */
export function runProgress(run: FlowRun): string {
  const currentIndex = run.steps.findIndex(
    (step) => step.status === 'running' || step.status === 'asking',
  );

  if (currentIndex === -1) {
    return 'Starting';
  }

  return `Step ${currentIndex + 1} of ${run.steps.length} · ${run.steps[currentIndex].name}`;
}

export function runStanding(run: FlowRun): FlowStanding {
  if (run.status === 'queued') {
    return 'waiting';
  }

  if (run.status === 'running') {
    return run.steps.some((step) => step.status === 'asking') ? 'asking' : 'running';
  }

  if (run.status !== 'done') {
    return 'failed';
  }

  return awaitsGoAhead(run) ? 'asking' : 'done';
}

/** Whether a finished run is waiting to be told it may start another flow. */
export function awaitsGoAhead(run: FlowRun): boolean {
  return run.handovers.some((handover) => handover.status === 'asking');
}

/** The other flow a flow hands its result to; null when it hands to none. */
export function handoverEnding(endings: FlowEnding[]): FlowHandoverEnding | null {
  return endings.find((ending) => ending.type === 'flow') ?? null;
}

/** The endings handing to this flow and no other; to none when it is null. */
export function withHandover(
  endings: FlowEnding[],
  handover: FlowHandoverEnding | null,
): FlowEnding[] {
  const resultEndings = endings.filter((ending) => ending.type !== 'flow');

  return handover ? [...resultEndings, handover] : resultEndings;
}

/** The flows one can hand to: every other. One that would lead back is refused when saved. */
export function handoverChoices(flows: Flow[], flowId: string | null): Flow[] {
  return flows.filter((flow) => flow.id !== flowId);
}

/** How a handover went, in a line. */
export function handoverLine(handover: FlowHandover): string {
  if (handover.status === 'asking') {
    return `Start “${handover.name}” with this result?`;
  }

  if (handover.status === 'started') {
    return `Started “${handover.name}”`;
  }

  return `“${handover.name}” was not started. ${handover.note ?? ''}`.trim();
}

/** A run in a line: where it is while it runs, how and when it ended once it has. */
export function runLine(run: FlowRun): string {
  if (run.status === 'queued') {
    return 'Waiting its turn';
  }

  if (run.status === 'running') {
    return runProgress(run);
  }

  if (run.status === 'done') {
    return doneLine(run);
  }

  return run.status === 'stopped'
    ? `Stopped ${dateTime(run.finishedAt)}`
    : `Failed ${dateTime(run.finishedAt)}`;
}

/** A finished run in a line: waiting for a go-ahead, ended at a condition, or simply run. */
function doneLine(run: FlowRun): string {
  if (awaitsGoAhead(run)) {
    return 'Waiting for your go-ahead';
  }

  return run.endedEarly
    ? `Ended early ${dateTime(run.finishedAt)}`
    : `Ran ${dateTime(run.finishedAt)}`;
}

/** A flow's latest activity, for its card: paused, never run, or its latest run in a line. */
export function flowActivity(flow: Flow): FlowActivity {
  if (isUnfinished(flow.latestRun)) {
    return { standing: runStanding(flow.latestRun), line: runLine(flow.latestRun) };
  }

  if (flow.paused) {
    return { standing: 'idle', line: 'Paused' };
  }

  if (!flow.latestRun) {
    return { standing: 'idle', line: 'Not run yet' };
  }

  return { standing: runStanding(flow.latestRun), line: runLine(flow.latestRun) };
}

/** How one step of a flow went in a run; null when the run had no such step. */
export function runStep(run: FlowRun | null, stepId: string): FlowRunStep | null {
  return run?.steps.find((step) => step.stepId === stepId) ?? null;
}

/** "42s", "3m 05s": how long a step or a run took, or has taken so far. */
export function elapsed(startedAt: string | null, finishedAt: string | null, now = Date.now()) {
  if (!startedAt) {
    return '';
  }

  const seconds = Math.max(
    0,
    Math.round(
      ((finishedAt ? new Date(finishedAt).getTime() : now) - new Date(startedAt).getTime()) / 1000,
    ),
  );

  return seconds < 60
    ? `${seconds}s`
    : `${Math.floor(seconds / 60)}m ${String(seconds % 60).padStart(2, '0')}s`;
}

/** The chats that are not a flow's run: a run's chat is reached from its flow, not from a list. */
export function withoutFlowRuns(sessions: Session[], flows: Flow[]): Session[] {
  const runSessionIds = new Set(flows.flatMap((flow) => flow.sessionIds));

  return sessions.filter((session) => !runSessionIds.has(session.id));
}

export function projectFlows(flows: Flow[], projectId: string): Flow[] {
  return flows.filter((flow) => flow.projectId === projectId);
}

/**
 * The steps with one dropped onto another: it takes that step's place, and the steps between
 * the two shift towards where it came from. Unchanged when either is not among them.
 */
export function withStepPlaced(
  steps: FlowStep[],
  stepId: string,
  targetStepId: string,
): FlowStep[] {
  const fromIndex = steps.findIndex((step) => step.id === stepId);
  const toIndex = steps.findIndex((step) => step.id === targetStepId);

  if (fromIndex < 0 || toIndex < 0 || fromIndex === toIndex) {
    return steps;
  }

  const placedSteps = steps.filter((step) => step.id !== stepId);

  placedSteps.splice(toIndex, 0, steps[fromIndex]);

  return placedSteps;
}
