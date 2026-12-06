import type { z } from 'zod';
import type {
  cloudKeySchema,
  cloudModelIdSchema,
  cloudModelSchema,
  cloudSearchSchema,
  modelOverviewSchema,
  storedCloudSchema,
} from './model.schema.js';

export type ModelOverview = z.infer<typeof modelOverviewSchema>;

export type CloudModel = z.infer<typeof cloudModelSchema>;

export type CloudKeyInput = z.infer<typeof cloudKeySchema>;

export type CloudSearchInput = z.infer<typeof cloudSearchSchema>;

export type CloudModelIdInput = z.infer<typeof cloudModelIdSchema>;

export type StoredCloud = z.infer<typeof storedCloudSchema>;

/** Lemonade labels what each model is for. A server that labels nothing offers only chat models. */
export const CHAT_LABEL = 'chat';

export const DEFAULT_MODEL_CONTEXT = 131_072;

export const DEFAULT_MODEL_SLOTS = 1;

export const DEFAULT_MODEL_URL = 'http://127.0.0.1:13305/api/v1';

/** A status check must not hold the settings page up when the model server is down. */
export const MODEL_SERVER_TIMEOUT_MS = 4000;

export const CLOUD_FILE = 'cloud.json';

export const OPENROUTER_URL = 'https://openrouter.ai/api/v1';

/** The line of Hermes' own .env it reads the OpenRouter key from, at each call. */
export const OPENROUTER_KEY_VARIABLE = 'OPENROUTER_API_KEY';

export const PROFILE_ENV_FILE = '.env';

/** What Hermes calls the provider every model of the local model server is reached through. */
export const LOCAL_PROVIDER = 'custom';

export const CLOUD_PROVIDER = 'openrouter';

/** The assistant works by calling tools, so a model that takes none cannot be one of its models. */
export const TOOLS_PARAMETER = 'tools';

export const CLOUD_SEARCH_LIMIT = 30;

/** OpenRouter's catalogue changes by the day, not the minute. */
export const CLOUD_CATALOGUE_TTL_MS = 60 * 60_000;

export const CLOUD_TIMEOUT_MS = 15_000;

export const TOKENS_PER_PRICE_UNIT = 1_000_000;
