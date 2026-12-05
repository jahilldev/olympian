import type { z } from 'zod';
import type { systemSchema } from './health.schema.js';

export type System = z.infer<typeof systemSchema>;

export type Problem = System['problems'][number];

/** Under the Hermes profile directory: every warning and error any part of Hermes logs. */
export const PROBLEM_LOG_PATH = ['logs', 'errors.log'];

/** Only the end of the log is read; it grows for as long as the profile lives. */
export const PROBLEM_LOG_TAIL_BYTES = 128 * 1024;

export const PROBLEM_LIMIT = 12;

export const PROBLEM_MESSAGE_LENGTH = 240;

/** `2026-12-05 21:07:53,991 WARNING [session] agent.loop: message`; the session tag is optional. */
export const PROBLEM_LINE_PATTERN =
  /^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}:\d{2}),\d+ (ERROR|WARNING) (?:\[[^\]]*\] )?([\w.]+): (.*)$/;

export const MEMINFO_FILE = '/proc/meminfo';

export const ASSISTANT_SERVICE = 'Assistant';

export const MODEL_SERVICE = 'Model server';
