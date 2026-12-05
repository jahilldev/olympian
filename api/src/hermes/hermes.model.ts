export const HERMES_PROFILE = 'achilles';

export const DEFAULT_HERMES_API_URL = 'http://127.0.0.1:8642';

export const HERMES_REQUEST_TIMEOUT_MS = 15_000;

export interface HermesRequest {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined>;
  /** Aborting it ends the request; on a chat stream Hermes then interrupts the run. */
  signal?: AbortSignal;
}
