import {
  FLOW_STEP_MODES,
  type FlowRunStep,
  type FlowStep,
  type ModelOverview,
  type StepMove,
} from '../../model';
import { elapsed } from '../../utility/flows';
import { FlowStanding } from '../FlowStanding';
import { Icon } from '../Icon';
import { Markdown } from '../Markdown';
import { ModelSelect } from '../ModelSelect';

interface StepCardProps {
  step: FlowStep;
  /** The models there are to do it; null while the model server is being asked. */
  overview: ModelOverview | null;
  /** Counted from one. */
  position: number;
  open: boolean;
  /** How the step went in the run being shown; null when there is none, or it had no such step. */
  runStep: FlowRunStep | null;
  /** Which ways it can move: not earlier when first, not later when last. */
  canMove: Record<StepMove, boolean>;
  /** False for a flow's only step. */
  canRemove: boolean;
  onToggle: () => void;
  onChange: (changes: Partial<FlowStep>) => void;
  onMove: (move: StepMove) => void;
  onRemove: () => void;
}

const FIELD_CLASS =
  'focus-ring w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-[15px] placeholder:text-muted';

const TOOL_CLASS =
  'focus-ring flex items-center gap-1.5 rounded-full px-3 py-2 text-sm text-muted hover:text-ink disabled:opacity-30';

/** One step of a flow: a line when closed, its words to edit when open, and how it last went. */
export function StepCard(props: StepCardProps) {
  const { step, position, open, runStep, canMove, onChange } = props;
  const standing = runStep?.status ?? null;

  return (
    <section
      class={`rounded-2xl border bg-surface ${standing === 'running' ? 'border-accent/50' : 'border-line'}`}
    >
      <button
        type="button"
        class="focus-ring flex w-full items-center gap-3 rounded-2xl p-4 text-left"
        aria-expanded={open}
        onClick={props.onToggle}
      >
        <span class="flex size-7 shrink-0 items-center justify-center rounded-full bg-raised text-xs font-medium text-muted">
          {position}
        </span>
        <span class="min-w-0 flex-1">
          <span class="block truncate text-[15px] font-medium">{step.name || 'Untitled step'}</span>
          <span class="block truncate text-sm text-muted">
            {runStep?.startedAt
              ? elapsed(runStep.startedAt, runStep.finishedAt)
              : step.prompt || 'Say what to do'}
          </span>
        </span>
        {standing && standing !== 'waiting' && <FlowStanding standing={standing} />}
        <Icon
          name="chevron"
          class={`size-4 shrink-0 text-muted transition-transform ${open ? 'rotate-90' : ''}`}
        />
      </button>
      {open && (
        <div class="flex flex-col gap-3 border-t border-line p-4">
          <input
            class={FIELD_CLASS}
            value={step.name}
            placeholder="Name, such as Shortlist"
            aria-label="Step name"
            onInput={(event) => onChange({ name: event.currentTarget.value })}
          />
          <textarea
            class={`${FIELD_CLASS} min-h-28 resize-y leading-6`}
            value={step.prompt}
            placeholder="What to do in this step. It works from the steps before it."
            aria-label="What to do"
            onInput={(event) => onChange({ prompt: event.currentTarget.value })}
          />
          <label class="flex flex-col gap-1.5 text-sm font-medium">
            Only go on if
            <input
              class={FIELD_CLASS}
              value={step.continueIf ?? ''}
              placeholder="Always goes on. Or: the price has dropped"
              onInput={(event) => onChange({ continueIf: event.currentTarget.value })}
            />
          </label>
          <div class="flex flex-wrap gap-1.5" role="group" aria-label="How much thought">
            {FLOW_STEP_MODES.map(({ mode, label }) => (
              <button
                key={mode}
                type="button"
                class={`focus-ring rounded-full border px-3 py-1.5 text-sm transition-colors ${
                  step.mode === mode
                    ? 'border-accent bg-accent/10 text-accent'
                    : 'border-line text-muted hover:text-ink'
                }`}
                aria-pressed={step.mode === mode}
                onClick={() => onChange({ mode })}
              >
                {label}
              </button>
            ))}
          </div>
          <ModelSelect
            overview={props.overview}
            modelId={step.model}
            onChange={(model) => onChange({ model })}
          />
          <label class="flex flex-col gap-1.5 text-sm font-medium">
            If it fails, try once more with
            <ModelSelect
              overview={props.overview}
              modelId={step.fallbackModel}
              label="The model it is tried again with"
              noneLabel="Nothing: the run fails"
              onChange={(fallbackModel) => onChange({ fallbackModel })}
            />
          </label>
          <div class="-mx-1 flex flex-wrap items-center">
            <button
              type="button"
              class={TOOL_CLASS}
              disabled={!canMove.earlier}
              onClick={() => props.onMove('earlier')}
            >
              <Icon name="up" class="size-4" />
              Earlier
            </button>
            <button
              type="button"
              class={TOOL_CLASS}
              disabled={!canMove.later}
              onClick={() => props.onMove('later')}
            >
              <Icon name="down" class="size-4" />
              Later
            </button>
            <button
              type="button"
              class={`${TOOL_CLASS} ml-auto hover:text-danger`}
              disabled={!props.canRemove}
              onClick={props.onRemove}
            >
              <Icon name="trash" class="size-4" />
              Remove
            </button>
          </div>
        </div>
      )}
      {runStep?.fellBack && (
        <p class="border-t border-line px-4 py-2 text-xs text-muted">
          It failed the first time and was tried again with the other model.
        </p>
      )}
      {runStep?.output && (
        <details class="border-t border-line">
          <summary class="focus-ring cursor-pointer list-none rounded-b-2xl px-4 py-3 text-sm text-muted">
            What it replied
          </summary>
          <div class="px-4 pb-4">
            <Markdown text={runStep.output} />
          </div>
        </details>
      )}
    </section>
  );
}
