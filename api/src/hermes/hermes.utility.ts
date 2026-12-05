import type { HermesRequest } from './hermes.model.js';

export function hermesUrl(
  apiUrl: string,
  path: string,
  query: HermesRequest['query'] = {},
): string {
  const url = new URL(`${apiUrl}${path}`);

  for (const [name, value] of Object.entries(query)) {
    if (value !== undefined) {
      url.searchParams.set(name, String(value));
    }
  }

  return url.toString();
}

/** Hermes answers errors as `{error: "…"}` or OpenAI's `{error: {message}}`. */
export function hermesErrorMessage(body: unknown, status: number): string {
  const error = (body as { error?: unknown } | null)?.error;

  if (typeof error === 'string') {
    return error;
  }

  const message = (error as { message?: unknown } | undefined)?.message;

  return typeof message === 'string' ? message : `Hermes answered ${status}`;
}
