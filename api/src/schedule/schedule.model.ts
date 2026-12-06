import type { z } from 'zod';
import type {
  hermesJobSchema,
  jobCreateSchema,
  jobRunSchema,
  jobSchema,
  jobUpdateSchema,
  runStartedSchema,
  watchCreateSchema,
} from './schedule.schema.js';

export type JobCreateInput = z.infer<typeof jobCreateSchema>;

export type JobUpdateInput = z.infer<typeof jobUpdateSchema>;

/** What Hermes' own API takes of a job: everything but the model that runs it and its project. */
export type JobFields = Omit<JobCreateInput, 'model' | 'projectId'>;

/** What is kept of a job outside Hermes: the model that runs it, and the project it works in. */
export type JobPlacing = Pick<JobCreateInput, 'model' | 'projectId'>;

export type WatchCreateInput = z.infer<typeof watchCreateSchema>;

export type RunStartedInput = z.infer<typeof runStartedSchema>;

export type Job = z.infer<typeof jobSchema>;

export type JobRun = z.infer<typeof jobRunSchema>;

export type HermesJob = z.infer<typeof hermesJobSchema>;

/** A job's run that ended with something to pass on, and what it replied. */
export interface FinishedRun {
  job: Job;
  output: string;
}

/** Jobs keep their output on disk rather than in a chat, so a run reaches no messaging platform. */
export const JOB_DELIVERY = 'local';

/** Under the Hermes profile directory: `cron/output/<job id>/<YYYY-MM-DD_HH-MM-SS>.md`. */
export const JOB_OUTPUT_PATH = ['cron', 'output'];

/** The session each job's latest run is written in, by job: Hermes keeps the session and not whose it is. */
export const RUN_SESSIONS_FILE = 'job-sessions.json';

export const JOB_ID_PATTERN = /^[a-f0-9]{12}$/;

export const JOB_RUN_LIMIT = 20;

export const JOB_WATCH_INTERVAL_MS = 60_000;

export const PAUSED_STATE = 'paused';

export const FAILED_STATUS = 'error';

/** What Hermes calls a run that has started and not finished; one only claimed has yet to begin. */
export const RUNNING_EXECUTION_STATUS = 'running';

/** In a run's output file, everything after this heading is what the assistant replied. */
export const RUN_RESPONSE_HEADING = '\n## Response\n';

/** The first line of a watch's prompt, before what it watches: how a job is known to be one. */
export const WATCH_PROMPT_MARK = 'WATCH: ';

/** Where each watch keeps what it found last time, inside the workspace. */
export const WATCHES_DIRECTORY = 'watches';

/** The line a watch's reply begins with when what it watches is as it was. */
export const WATCH_UNCHANGED_LINE = 'NO CHANGE';

/**
 * Hermes' own word for a run with nothing to report, which it teaches every job. A watch told
 * to say NO CHANGE sometimes says this instead, and it means the same.
 */
export const HERMES_SILENT_MARK = '[SILENT]';

/** What a watch's reply begins with when something changed, before a sentence saying what. */
export const WATCH_CHANGED_MARK = 'CHANGED:';

export const WATCH_NAME_LENGTH = 60;

/** What one run of a watch found: nothing new, or a change in a sentence with the details after it. */
export type WatchOutcome = { changed: false } | { changed: true; summary: string };
