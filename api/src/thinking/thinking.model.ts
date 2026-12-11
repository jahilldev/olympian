import type { z } from 'zod';
import type { thinkingSettingsSchema } from './thinking.schema.js';

export type ThinkingSettings = z.infer<typeof thinkingSettingsSchema>;

/** Where the setting is kept in the data folder. */
export const THINKING_FILE = 'thinking.json';

/** Writes the setting into the profile's config.yaml; relative to the server's working folder. */
export const APPLY_THINKING_SCRIPT = '../scripts/apply-thinking.mjs';
