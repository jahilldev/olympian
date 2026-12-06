import type { z } from 'zod';
import type { activityEntrySchema, activitySchema, jobToolSchema } from './activity.schema.js';

export type ActivityEntry = z.infer<typeof activityEntrySchema>;

export type Activity = z.infer<typeof activitySchema>;

export type JobToolInput = z.infer<typeof jobToolSchema>;

/** A tool a reply used, as its run reports it. */
export interface ToolUse {
  name: string;
  status: 'started' | 'completed' | 'failed';
  preview: string | null;
}

export const ACTIVITY_FILE = 'activity.json';

/** How many entries are kept; the oldest go first. */
export const ACTIVITY_LIMIT = 500;

export const ACTIVITY_DETAIL_LENGTH = 400;

/** What a command that was asked about is listed as, since no service did it. */
export const COMMAND_ACTION = 'command';

export const ACTIVITY_ERROR_LENGTH = 300;
