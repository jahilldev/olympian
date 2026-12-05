import type { z } from 'zod';
import type { modelOverviewSchema } from './model.schema.js';

export type ModelOverview = z.infer<typeof modelOverviewSchema>;

export const DEFAULT_MODEL_URL = 'http://127.0.0.1:13305/api/v1';

/** A status check must not hold the settings page up when the model server is down. */
export const MODEL_SERVER_TIMEOUT_MS = 4000;
