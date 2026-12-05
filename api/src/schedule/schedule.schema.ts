import { z } from 'zod';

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
});

export const jobUpdateSchema = jobCreateSchema.partial();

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
});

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
  last_run_at: z.string().nullish(),
  last_status: z.string().nullish(),
  last_error: z.string().nullish(),
  repeat: z.object({ times: z.number().nullish(), completed: z.number().nullish() }).nullish(),
  skills: z.array(z.string()).nullish(),
});

export const hermesJobListSchema = z.object({ jobs: z.array(hermesJobSchema) });

export const hermesJobEnvelopeSchema = z.object({ job: hermesJobSchema });
