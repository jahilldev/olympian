import type { z } from 'zod';
import type {
  hermesJobSchema,
  jobCreateSchema,
  jobRunSchema,
  jobSchema,
  jobUpdateSchema,
} from './schedule.schema.js';

export type JobCreateInput = z.infer<typeof jobCreateSchema>;

export type JobUpdateInput = z.infer<typeof jobUpdateSchema>;

export type Job = z.infer<typeof jobSchema>;

export type JobRun = z.infer<typeof jobRunSchema>;

export type HermesJob = z.infer<typeof hermesJobSchema>;

/** Jobs keep their output on disk rather than in a chat, so a run reaches no messaging platform. */
export const JOB_DELIVERY = 'local';

/** Under the Hermes profile directory: `cron/output/<job id>/<YYYY-MM-DD_HH-MM-SS>.md`. */
export const JOB_OUTPUT_PATH = ['cron', 'output'];

export const JOB_ID_PATTERN = /^[a-f0-9]{12}$/;

export const JOB_RUN_LIMIT = 20;

export const JOB_WATCH_INTERVAL_MS = 60_000;

export const PAUSED_STATE = 'paused';

export const FAILED_STATUS = 'error';

/** In a run's output file, everything after this heading is what the assistant replied. */
export const RUN_RESPONSE_HEADING = '\n## Response\n';
