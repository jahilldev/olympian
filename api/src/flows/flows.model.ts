import type { z } from 'zod';
import type {
  flowCreateSchema,
  flowRunSchema,
  flowRunStepSchema,
  flowSchema,
  flowStepSchema,
  flowUpdateSchema,
  storedFlowSchema,
} from './flows.schema.js';

export type FlowCreateInput = z.infer<typeof flowCreateSchema>;

export type FlowUpdateInput = z.infer<typeof flowUpdateSchema>;

export type StoredFlow = z.infer<typeof storedFlowSchema>;

export type Flow = z.infer<typeof flowSchema>;

export type FlowStep = z.infer<typeof flowStepSchema>;

export type FlowRun = z.infer<typeof flowRunSchema>;

export type FlowRunStep = z.infer<typeof flowRunStepSchema>;

/** What set a run going: a person, or a job's run with what it reported. */
export interface FlowStart {
  /** In words, for the run's record: "By hand", or the job's name. */
  startedBy: string;
  /** What the job that started it reported; null when a person did. */
  report: string | null;
}

/** One step as the assistant is asked to do it. */
export interface StepBriefing {
  flowName: string;
  step: FlowStep;
  /** Counted from one. */
  position: number;
  stepCount: number;
  start: FlowStart;
}

/** How one step ended: with a reply, or with why it has none. */
export type StepOutcome = { reply: string } | { failure: string };

export const FLOWS_FILE = 'flows.json';

export const FLOW_RUNS_FILE = 'flow-runs.json';

/** How many runs of each flow are kept; an older one goes, and the chat it was written in. */
export const FLOW_RUN_LIMIT = 20;

/**
 * How much of what a job reported the first step is given. A report is a reply of the model's,
 * rarely this long; one that is would crowd the step's own instructions out.
 */
export const START_REPORT_LIMIT = 12_000;

export const MANUAL_START = 'By hand';

/** Why a run that was under way when the server stopped has no result. */
export const INTERRUPTED_ERROR = 'The server restarted while this was running';

export const STOPPED_ERROR = 'Stopped';

/** The folder, in a project's folder or the workspace, that results kept as files go in. */
export const FLOW_RESULTS_DIRECTORY = 'flows';

export const FLOW_ID_BYTES = 6;
