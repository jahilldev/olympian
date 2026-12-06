import { z } from 'zod';
import { replyModeSchema } from '../chat/chat.schema.js';

const flowNameSchema = z.string().trim().min(1).max(80);

export const flowTriggerSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('manual') }).describe('Started by hand, from the app or a chat'),
  z
    .object({
      type: z.literal('job'),
      jobId: z.string().regex(/^[a-f0-9]{12}$/),
    })
    .describe('Started when a scheduled task finishes, or a watch reports a change'),
]);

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
});

export const flowEndingSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('notify') }).describe('Tells the phone, with the result'),
  z.object({ type: z.literal('file') }).describe('Keeps the result as a workspace file'),
]);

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
  steps: z.array(flowRunStepSchema),
  files: z.array(z.string()).describe('Workspace paths of files the run kept'),
});

export const flowRunsSchema = z.array(flowRunSchema);

export const flowSchema = storedFlowSchema.extend({
  latestRun: flowRunSchema.nullable(),
  sessionIds: z.array(z.string()).describe('The chats of its runs, which no list of chats shows'),
});
