import { z } from 'zod';
import { approvalChoiceSchema } from '../chat/chat.schema.js';

export const activityEntrySchema = z.object({
  id: z.string(),
  at: z.string(),
  sessionId: z.string().nullable().describe('The chat it happened in; null for a scheduled task'),
  jobId: z
    .string()
    .nullable()
    .default(null)
    .describe('The scheduled task whose run did it; null when a chat did'),
  service: z
    .string()
    .nullable()
    .describe('The connected service that was used; null for a command on this machine'),
  action: z.string().describe("The service's tool, or `command`"),
  detail: z.string().nullable().describe('What it was given, or the command itself'),
  approval: approvalChoiceSchema.nullable().describe('How it was answered, when it asked first'),
  outcome: z.enum(['started', 'completed', 'failed', 'denied']),
  error: z
    .string()
    .nullable()
    .default(null)
    .describe('Why it failed, in the words of what refused it, when that is known'),
});

export const activitySchema = z.object({
  entries: z.array(activityEntrySchema).describe('Newest first'),
});

/** As kept in `data/activity.json`, oldest first. */
export const storedActivitySchema = z.array(activityEntrySchema);

/** A tool a scheduled run used, as the plugin reports it once the tool has returned. */
export const jobToolSchema = z.object({
  jobId: z.string().min(1).max(200),
  toolName: z.string().min(1).max(300),
  detail: z.string().max(4000).nullable().describe('What the tool was given'),
  failed: z.boolean(),
  error: z.string().max(2000).nullable().default(null).describe('Why it failed, when it did'),
  runId: z.string().max(200).default('').describe('Which run of the task it was'),
});
