import type { z } from 'zod';
import type { helperSchema, helperStartedSchema, helperStoppedSchema } from './helpers.schema.js';

export type HelperStartedInput = z.infer<typeof helperStartedSchema>;

export type HelperStoppedInput = z.infer<typeof helperStoppedSchema>;

export type Helper = z.infer<typeof helperSchema>;

/** A helper at work, under the chat it works for: a helper's own helper works for the same chat. */
export interface RunningHelper extends Helper {
  sessionId: string;
}

/**
 * How often, while helpers are at work, the gateway is asked whether any still are. A helper
 * the gateway lost in a restart never says it stopped; this is how it stops being shown.
 */
export const HELPERS_CHECK_INTERVAL_MS = 60_000;
