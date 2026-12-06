import type { z } from 'zod';
import type {
  flowCreateSchema,
  flowEndingSchema,
  flowHandoverSchema,
  flowRunSchema,
  flowRunStepSchema,
  flowSchema,
  flowStartSchema,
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

export type FlowStartInput = z.infer<typeof flowStartSchema>;

export type FlowHandover = z.infer<typeof flowHandoverSchema>;

export type FlowHandoverEnding = Extract<z.infer<typeof flowEndingSchema>, { type: 'flow' }>;

/** What set a run going: a person, a chat, a job's run or another flow, with what it passed on. */
export interface FlowStart {
  /** In words, for the run's record: "By hand", or the name of the job or flow. */
  startedBy: string;
  /** What the first step is given to work from; null when it was started with nothing. */
  report: string | null;
  /** How many flows in a row led here: none for a run no flow started. */
  depth: number;
}

/** A handover that waits for a go-ahead, as the inbox lists it. */
export interface WaitingHandover {
  flowId: string;
  runId: string;
  targetFlowId: string;
  flowName: string;
  targetName: string;
  /** The result the waiting flow would be given. */
  result: string;
}

/** A flow whose newest run failed, as the inbox lists it. */
export interface FlowFailure {
  flowId: string;
  flowName: string;
  error: string;
  failedAt: string;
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

/** Whether what a step must leave true does hold, as the assistant judged it. */
export interface ConditionVerdict {
  /** Unclear when the answer began with neither yes nor no. */
  verdict: 'holds' | 'fails' | 'unclear';
  /** The sentence it gave for its answer. */
  reason: string;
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

export const SEEN_RELEASES_FILE = 'flow-releases.json';

export const DEFAULT_GITHUB_API_URL = 'https://api.github.com';

export const GITHUB_API_VERSION = '2022-11-28';

export const GITHUB_REQUEST_TIMEOUT_MS = 15_000;

/** Asked without a token GitHub allows sixty requests an hour, so a few repositories fit well inside it. */
export const RELEASE_CHECK_INTERVAL_MS = 15 * 60_000;

export const HOOK_START = 'A web call';

export const MANUAL_START = 'By hand';

export const CHAT_START = 'A chat';

/**
 * How many flows may start one another in a row. A flow cannot be saved to lead back to itself,
 * so this is not what stops a loop; it stops a long chain running up work nobody is watching.
 */
export const FLOW_CHAIN_LIMIT = 5;

export const HANDOVER_GONE_NOTE = 'That flow has been deleted';

export const HANDOVER_PAUSED_NOTE = 'That flow is paused';

export const HANDOVER_CHAIN_NOTE = 'Too many flows in a row';

export const HANDOVER_DECLINED_NOTE = 'You chose not to start it';

/** Why a run that was under way when the server stopped has no result. */
export const INTERRUPTED_ERROR = 'The server restarted while this was running';

export const STOPPED_ERROR = 'Stopped';

export const CONDITION_UNCLEAR_ERROR = 'it could not be told whether the flow should go on';

/** The folder, in a project's folder or the workspace, that results kept as files go in. */
export const FLOW_RESULTS_DIRECTORY = 'flows';

export const FLOW_ID_BYTES = 6;
