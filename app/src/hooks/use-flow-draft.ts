import { useState } from 'preact/hooks';
import type {
  Flow,
  FlowHandoverEnding,
  FlowInput,
  FlowResultEnding,
  FlowStep,
  FlowTrigger,
  StepMove,
} from '../model';
import { HOOK_KEY_BYTES } from '../model';
import {
  emptyFlow,
  flowInput,
  isCompleteFlow,
  newStep,
  withHandover,
  withStepAdded,
  withStepMoved,
  withStepPlaced,
} from '../utility/flows';

/**
 * A flow as it is being edited, before it is saved: its trigger, its steps in order and its
 * endings, with which step is open. A new flow starts with one empty step, open.
 */
export function useFlowDraft(flow: Flow | null, projectId: string | null) {
  const [saved, setSaved] = useState(() => (flow ? flowInput(flow) : emptyFlow(projectId)));
  const [draft, setDraft] = useState<FlowInput>(saved);
  // Made once for the draft, so picking another way to start it and coming back gives the same address.
  const [hookKey] = useState(() =>
    Array.from(crypto.getRandomValues(new Uint8Array(HOOK_KEY_BYTES)), (byte) =>
      byte.toString(16).padStart(2, '0'),
    ).join(''),
  );
  const [openStepId, setOpenStepId] = useState<string | null>(flow ? null : draft.steps[0].id);

  const changeSteps = (change: (steps: FlowStep[]) => FlowStep[]) =>
    setDraft((current) => ({ ...current, steps: change(current.steps) }));

  return {
    draft,
    openStepId,
    unsaved: JSON.stringify(draft) !== JSON.stringify(saved),
    complete: isCompleteFlow(draft),
    hookKey,
    /** The draft as the server takes it, with stray spaces off its names and prompts. */
    input: (): FlowInput => ({
      ...draft,
      name: draft.name.trim(),
      steps: draft.steps.map((step) => ({
        ...step,
        name: step.name.trim(),
        prompt: step.prompt.trim(),
        continueIf: step.continueIf?.trim() || null,
      })),
    }),
    markSaved: () => setSaved(draft),
    setName: (name: string) => setDraft((current) => ({ ...current, name })),
    setProject: (chosenProjectId: string | null) =>
      setDraft((current) => ({ ...current, projectId: chosenProjectId })),
    setTrigger: (trigger: FlowTrigger) => setDraft((current) => ({ ...current, trigger })),
    toggleStep: (stepId: string) =>
      setOpenStepId((current) => (current === stepId ? null : stepId)),
    addStep: (afterIndex: number) => {
      const step = newStep();

      changeSteps((steps) => withStepAdded(steps, afterIndex, step));
      setOpenStepId(step.id);
    },
    changeStep: (stepId: string, changes: Partial<FlowStep>) =>
      changeSteps((steps) =>
        steps.map((step) => (step.id === stepId ? { ...step, ...changes } : step)),
      ),
    moveStep: (stepId: string, move: StepMove) =>
      changeSteps((steps) => withStepMoved(steps, stepId, move)),
    placeStep: (stepId: string, targetStepId: string) =>
      changeSteps((steps) => withStepPlaced(steps, stepId, targetStepId)),
    removeStep: (stepId: string) =>
      changeSteps((steps) => steps.filter((step) => step.id !== stepId)),
    setHandover: (handover: FlowHandoverEnding | null) =>
      setDraft((current) => ({ ...current, endings: withHandover(current.endings, handover) })),
    toggleEnding: (type: FlowResultEnding) =>
      setDraft((current) => ({
        ...current,
        endings: current.endings.some((ending) => ending.type === type)
          ? current.endings.filter((ending) => ending.type !== type)
          : [...current.endings, { type }],
      })),
  };
}
