import type { z } from 'zod';
import type { replyStatsSchema, storedStatsSchema } from './usage.schema.js';

export type ReplyStats = z.infer<typeof replyStatsSchema>;

export type StoredStats = z.infer<typeof storedStatsSchema>;

export const REPLY_STATS_FILE = 'reply-stats.json';
