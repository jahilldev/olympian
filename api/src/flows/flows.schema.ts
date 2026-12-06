import { z } from 'zod';
import { replyModeSchema } from '../chat/chat.schema.js';

const flowNameSchema = z.string().trim().min(1).max(80);

const flowIdSchema = z.string().regex(/^[a-f0-9]{12}$/);

export const flowTriggerSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('manual') }).describe('Started by hand, from the app or a chat'),
  z
    .object({
      type: z.literal('job'),
      jobId: z.string().regex(/^[a-f0-9]{12}$/),
    })
    .describe('Started when a scheduled task finishes, or a watch reports a change'),
  z
    .object({
      type: z.literal('release'),
      repository: z
        .string()
        .trim()
        .regex(/^[\w.-]+\/[\w.-]+$/, 'Name it as owner/repository')
        .max(140),
    })
    .describe('Started when a public GitHub repository publishes a release'),
  z
    .object({ type: z.literal('hook'), key: z.string().regex(/^[a-f0-9]{32}$/) })
    .describe('Started by a request to its own address, which the key makes unguessable'),
]);

/** GitHub's latest release of a repository, as far as a flow reads it. */
export const githubReleaseSchema = z.object({
  tag_name: z.string(),
  name: z.string().nullish(),
  html_url: z.string(),
  body: z.string().nullish(),
});

/** As kept in `data/flow-releases.json`: the newest release seen of each repository. */
export const seenReleasesSchema = z.record(z.string(), z.string());

export const flowStepSchema = z.object({
  id: z.string().min(1).max(40),
  name: z.string().trim().min(1).max(80),
  prompt: z.string().trim().min(1).max(5000).describe('What the assistant is asked to do'),
  mode: replyModeSchema,
  model: z
    .string()
    .min(1)
    .max(200)
    .nullable()
    .default(null)
    .describe(
      'The model that does the step, local or from the cloud shortlist; null for the default',
    ),
  fallbackModel: z
    .string()
    .min(1)
    .max(200)
    .nullable()
    .default(null)
    .describe('The model the step is tried with once more when it fails; null to let it fail'),
  continueIf: z
    .string()
    .trim()
    .max(500)
    .nullable()
    .default(null)
    .describe(
      'What must hold after the step for the flow to go on, in plain words; null to always go on',
    ),
});

export const flowEndingSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('notify') }).describe('Tells the phone, with the result'),
  z.object({ type: z.literal('file') }).describe('Keeps the result as a workspace file'),
  z
    .object({
      type: z.literal('flow'),
      flowId: flowIdSchema,
      askFirst: z.boolean().default(false).describe('Whether it waits for a go-ahead first'),
    })
    .describe('Starts another flow, which works from the result'),
]);

export const flowStartSchema = z.object({
  source: z.enum(['app', 'chat']).default('app').describe('Where it was started from'),
  input: z
    .string()
    .trim()
    .max(12_000)
    .optional()
    .describe('What the first step is given to work from, when there is something'),
});

export const handoverAnswerSchema = z.object({
  targetFlowId: flowIdSchema.describe('The flow the run is waiting to hand its result to'),
  start: z.boolean().describe('True to start the flow that is waiting; false to leave it'),
});

export const flowCreateSchema = z.object({
  name: flowNameSchema,
  projectId: z.string().min(1).nullable().describe('The project the flow works in, if any'),
  trigger: flowTriggerSchema,
  steps: z.array(flowStepSchema).min(1).max(8),
  endings: z.array(flowEndingSchema).max(4),
});

export const flowUpdateSchema = flowCreateSchema.extend({ paused: z.boolean() }).partial();

export const storedFlowSchema = flowCreateSchema.extend({
  id: z.string(),
  paused: z.boolean(),
  createdAt: z.string(),
});

export const storedFlowsSchema = z.array(storedFlowSchema);

export const flowRunStepSchema = z.object({
  stepId: z.string(),
  name: z.string(),
  status: z.enum(['waiting', 'running', 'asking', 'done', 'failed']),
  startedAt: z.string().nullable(),
  finishedAt: z.string().nullable(),
  output: z.string().nullable().describe('What the step replied, once it has'),
  fellBack: z.boolean().default(false).describe('Whether it failed and was tried again'),
});

export const flowHandoverSchema = z.object({
  flowId: z.string(),
  name: z.string().describe('The name of the flow handed to, as it was then'),
  status: z.enum(['asking', 'started', 'skipped', 'failed']),
  runId: z.string().nullable().describe('The run it started, once it has'),
  note: z.string().nullable().describe('Why it was not started, when it was not'),
});

export const flowRunSchema = z.object({
  id: z.string(),
  flowId: z.string(),
  status: z.enum(['queued', 'running', 'done', 'failed', 'stopped']),
  startedBy: z.string().describe('What started the run, in words'),
  queuedAt: z.string(),
  startedAt: z.string().nullable(),
  finishedAt: z.string().nullable(),
  sessionId: z.string().nullable().describe('The chat the run is written in, to watch it live'),
  error: z.string().nullable(),
  endedEarly: z
    .string()
    .nullable()
    .default(null)
    .describe('Why it ended before its last step, when a condition did not hold'),
  steps: z.array(flowRunStepSchema),
  files: z.array(z.string()).describe('Workspace paths of files the run kept'),
  depth: z.number().int().default(0).describe('How many flows in a row led to this run'),
  handovers: z
    .array(flowHandoverSchema)
    .default([])
    .describe('The flows it handed its result to at the end, and how each went'),
});

export const flowRunsSchema = z.array(flowRunSchema);

export const flowSchema = storedFlowSchema.extend({
  latestRun: flowRunSchema.nullable(),
  sessionIds: z.array(z.string()).describe('The chats of its runs, which no list of chats shows'),
  runCosts: z
    .record(z.string(), z.number())
    .describe(
      'About what cloud models charged for each run that is kept, in US dollars, by run; a run that only used a local model is absent',
    ),
  monthCost: z
    .number()
    .nullable()
    .describe(
      'What its kept runs that began this month were charged in all; null when none was charged',
    ),
});
