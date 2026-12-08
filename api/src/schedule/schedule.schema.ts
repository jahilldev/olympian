import { z } from 'zod';

const jobModelSchema = z
  .string()
  .min(1)
  .max(200)
  .nullable()
  .describe('The model that runs it, local or from the cloud shortlist; null for the default');

const jobProjectSchema = z
  .string()
  .min(1)
  .max(100)
  .nullable()
  .describe('The project it works in: told what its chats are told, and let use what it may');

export const jobCreateSchema = z.object({
  name: z.string().trim().min(1).max(200),
  schedule: z
    .string()
    .trim()
    .min(1)
    .describe(
      'Hermes schedule text: "every 2h", "every monday 9am", "0 9 * * *", "30m" or an ISO time',
    ),
  prompt: z.string().trim().min(1).max(5000),
  repeat: z.number().int().min(1).max(1000).optional().describe('Stop after this many runs'),
  skills: z
    .array(z.string().min(1).max(100))
    .max(10)
    .optional()
    .describe('Skills loaded for the run'),
  model: jobModelSchema.optional(),
  projectId: jobProjectSchema.optional(),
});

export const jobUpdateSchema = jobCreateSchema.partial();

export const watchCreateSchema = z.object({
  subject: z
    .string()
    .trim()
    .min(1)
    .max(1000)
    .describe('What to keep an eye on, in plain words: a page, a price, a piece of news'),
  schedule: jobCreateSchema.shape.schedule,
  model: jobModelSchema.optional(),
  projectId: jobProjectSchema.optional(),
});

export const jobSchema = z.object({
  id: z.string(),
  name: z.string(),
  prompt: z.string(),
  schedule: z.string().describe('The schedule as Hermes reads it back'),
  paused: z.boolean(),
  nextRunAt: z.string().nullable(),
  lastRunAt: z.string().nullable(),
  lastStatus: z.string().nullable(),
  lastError: z.string().nullable(),
  repeat: z.number().nullable().describe('How many runs the job stops after; null runs for good'),
  runsCompleted: z.number(),
  skills: z.array(z.string()),
  model: z.string().nullable().describe('The model that runs it; null for the default'),
  running: z.boolean().describe('Whether a run of the job is under way now'),
  starting: z
    .boolean()
    .describe(
      'Whether a run was asked for and has not begun: Hermes begins it at its next check, within a minute',
    ),
  projectId: z.string().nullable().describe('The project it works in; null for none'),
  runSessionId: z
    .string()
    .nullable()
    .describe('The session its latest run is written in, to read as a chat; null when not known'),
  watch: z
    .string()
    .nullable()
    .describe('What the job watches for changes; null for a task that reports every run'),
});

export const runStartedSchema = z.object({
  jobId: z.string().min(1).max(100),
  sessionId: z.string().min(1).max(300),
});

export const storedRunSessionsSchema = z.record(z.string(), z.string());

export const jobRunSchema = z.object({
  ranAt: z.string().describe('ISO time the run finished'),
  output: z.string().describe('What the run produced, as markdown'),
  files: z.array(z.string()).describe('Workspace paths of files the output names'),
});

export const hermesJobSchema = z.object({
  id: z.string(),
  name: z.string().nullish(),
  prompt: z.string().nullish(),
  schedule_display: z.string().nullish(),
  enabled: z.boolean().nullish(),
  state: z.string().nullish(),
  next_run_at: z.string().nullish(),
  manual_run_at: z.string().nullish(),
  last_run_at: z.string().nullish(),
  last_status: z.string().nullish(),
  last_error: z.string().nullish(),
  repeat: z.object({ times: z.number().nullish(), completed: z.number().nullish() }).nullish(),
  skills: z.array(z.string()).nullish(),
  model: z.string().nullish(),
  live_execution: z.object({ status: z.string().nullish() }).nullish(),
});

export const hermesJobListSchema = z.object({ jobs: z.array(hermesJobSchema) });

export const hermesJobEnvelopeSchema = z.object({ job: hermesJobSchema });

export const hermesJobModelSchema = z.object({
  model: z.string().nullish(),
  error: z.string().nullish(),
});
