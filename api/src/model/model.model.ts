import type { z } from 'zod';
import type { modelOverviewSchema } from './model.schema.js';

export type ModelOverview = z.infer<typeof modelOverviewSchema>;

/** Lemonade labels what each model is for. A server that labels nothing offers only chat models. */
export const CHAT_LABEL = 'chat';

export const DEFAULT_MODEL_CONTEXT = 131_072;

export const DEFAULT_MODEL_SLOTS = 1;

export const DEFAULT_MODEL_URL = 'http://127.0.0.1:13305/api/v1';

/** A status check must not hold the settings page up when the model server is down. */
export const MODEL_SERVER_TIMEOUT_MS = 4000;
