import { useFlowDraft } from '../../hooks/use-flow-draft';
import { useFlowRuns } from '../../hooks/use-flow-runs';
import { useStepDrag } from '../../hooks/use-step-drag';
import {
  FLOW_STEP_LIMIT,
  type Flow,
  type FlowInput,
  type Job,
  type ModelOverview,
  type Project,
} from '../../model';
import { handoverChoices, isUnfinished, runStep } from '../../utility/flows';
import { Icon } from '../Icon';
import { EndingCard } from './EndingCard';
import { RunBanner } from './RunBanner';
import { RunHistory } from './RunHistory';
import { StepCard } from './StepCard';
import { StepJoin } from './StepJoin';
import { TriggerCard } from './TriggerCard';

interface FlowEditorProps {
  /** The flow being edited, or null for a new one. */
  flow: Flow | null;
  /** The project a new flow starts in; null for none. */
  projectId: string | null;
  projects: Project[];
  jobs: Job[];
  /** Every flow, for the ones this can hand its result to. */
  flows: Flow[];
  /** The models there are to do a step; null while the model server is being asked. */
  overview: ModelOverview | null;
  error: string | null;
  /** Resolves true when the flow was saved. */
  onSave: (flow: FlowInput) => Promise<boolean>;
  onDelete: () => void;
  onRun: () => void;
  onStop: (runId: string) => void;
  /** Resolves once a run's go-ahead to start another flow has been answered. */
  onAnswerHandover: (runId: string, targetFlowId: string, start: boolean) => Promise<unknown>;
  onPause: (paused: boolean) => void;
}

/**
 * A flow as a stack of cards, read from the top: what starts it, each step, and what happens to
 * the result. The same stack shows a run: each step carries how it went, live while it runs.
 */
export function FlowEditor(props: FlowEditorProps) {
  const { flow, projects, jobs, error } = props;
  const editor = useFlowDraft(flow, props.projectId);
  const history = useFlowRuns(flow);
  const stepDrag = useStepDrag(editor.placeStep);
  const { draft } = editor;
  const { shownRun } = history;
  const running = isUnfinished(flow?.latestRun ?? null);
  const canAddStep = draft.steps.length < FLOW_STEP_LIMIT;

  return (
    <div class="min-h-0 flex-1 overflow-y-auto px-4">
      <div class="mx-auto flex max-w-2xl flex-col gap-6 py-6">
        <div class="flex flex-col gap-2">
          <input
            class="focus-ring w-full rounded-xl border border-transparent bg-transparent px-1 py-1 font-display text-2xl tracking-tight placeholder:text-muted hover:border-line focus:border-line"
            value={draft.name}
            placeholder="Name this flow"
            aria-label="Flow name"
            onInput={(event) => editor.setName(event.currentTarget.value)}
          />
          <label class="flex items-center gap-2 px-1 text-sm text-muted">
            <Icon name="folder" class="size-4 shrink-0" />
            <select
              class="focus-ring min-w-0 rounded-md bg-transparent py-1 text-sm text-ink"
              aria-label="Project"
              value={draft.projectId ?? ''}
              onChange={(event) => editor.setProject(event.currentTarget.value || null)}
            >
              <option value="">No project</option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        {shownRun && (
          <RunBanner
            run={shownRun}
            onStop={() => props.onStop(shownRun.id)}
            onAnswerHandover={(targetFlowId, start) =>
              void props.onAnswerHandover(shownRun.id, targetFlowId, start).then(history.reload)
            }
          />
        )}
        <div class="flex flex-col">
          <TriggerCard
            trigger={draft.trigger}
            jobs={jobs}
            hookKey={editor.hookKey}
            onChange={editor.setTrigger}
          />
          <StepJoin onAdd={canAddStep ? () => editor.addStep(-1) : undefined} />
          {draft.steps.map((step, stepIndex) => (
            <div key={step.id} class="flex flex-col">
              <div
                class={`rounded-2xl ${stepDrag.overStepId === step.id ? 'ring-2 ring-accent/60' : ''}`}
                draggable={draft.steps.length > 1 && editor.openStepId !== step.id}
                {...stepDrag.handlers(step.id)}
              >
                <StepCard
                  step={step}
                  overview={props.overview}
                  position={stepIndex + 1}
                  open={editor.openStepId === step.id}
                  runStep={runStep(shownRun, step.id)}
                  canMove={{ earlier: stepIndex > 0, later: stepIndex < draft.steps.length - 1 }}
                  canRemove={draft.steps.length > 1}
                  onToggle={() => editor.toggleStep(step.id)}
                  onChange={(changes) => editor.changeStep(step.id, changes)}
                  onMove={(move) => editor.moveStep(step.id, move)}
                  onRemove={() => editor.removeStep(step.id)}
                />
              </div>
              <StepJoin onAdd={canAddStep ? () => editor.addStep(stepIndex) : undefined} />
            </div>
          ))}
          <EndingCard
            endings={draft.endings}
            handoverFlows={handoverChoices(props.flows, flow?.id ?? null)}
            onToggle={editor.toggleEnding}
            onHandover={editor.setHandover}
          />
        </div>
        {error && <p class="text-sm text-danger">{error}</p>}
        <div class="sticky bottom-0 -mx-4 flex items-center gap-2 border-t border-line bg-canvas/90 px-4 py-3 backdrop-blur">
          {(editor.unsaved || !flow) && (
            <button
              type="button"
              class="focus-ring rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-accent-ink disabled:opacity-30"
              disabled={!editor.complete}
              onClick={async () => (await props.onSave(editor.input())) && editor.markSaved()}
            >
              {flow ? 'Save' : 'Add flow'}
            </button>
          )}
          {flow && !editor.unsaved && (
            <button
              type="button"
              class="focus-ring flex items-center gap-1.5 rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-accent-ink disabled:opacity-30"
              disabled={running}
              onClick={props.onRun}
            >
              <Icon name="play" class="size-4" />
              {running ? 'Running' : 'Run now'}
            </button>
          )}
          {flow && flow.trigger.type === 'job' && (
            <button
              type="button"
              class="focus-ring flex items-center gap-1.5 rounded-full border border-line px-4 py-2.5 text-sm"
              onClick={() => props.onPause(!flow.paused)}
            >
              <Icon name={flow.paused ? 'check' : 'pause'} class="size-4 text-muted" />
              {flow.paused ? 'Resume' : 'Pause'}
            </button>
          )}
          {flow && (
            <button
              type="button"
              class="focus-ring ml-auto flex items-center gap-1.5 rounded-full px-3 py-2.5 text-sm text-danger"
              onClick={props.onDelete}
            >
              <Icon name="trash" class="size-4" />
              Delete
            </button>
          )}
        </div>
        {flow && history.runs && (
          <RunHistory
            runs={history.runs}
            runCosts={flow?.runCosts ?? {}}
            monthCost={flow?.monthCost ?? null}
            shownRunId={shownRun?.id ?? null}
            onShow={history.showRun}
          />
        )}
      </div>
    </div>
  );
}
