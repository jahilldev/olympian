import { z } from 'zod';
import { approvalChoiceSchema } from '../chat/chat.schema.js';

export const activityEntrySchema = z.object({
  id: z.string(),
  at: z.string(),
  sessionId: z.string().describe('The chat it happened in'),
  service: z
    .string()
    .nullable()
    .describe('The connected service that was used; null for a command on this machine'),
  action: z.string().describe("The service's tool, or `command`"),
  detail: z.string().nullable().describe('What it was given, or the command itself'),
  approval: approvalChoiceSchema.nullable().describe('How it was answered, when it asked first'),
  outcome: z.enum(['started', 'completed', 'failed', 'denied']),
});

export const activitySchema = z.object({
  entries: z.array(activityEntrySchema).describe('Newest first'),
});

/** As kept in `data/activity.json`, oldest first. */
export const storedActivitySchema = z.array(activityEntrySchema);
