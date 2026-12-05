import type { z } from 'zod';

/**
 * Parses a payload against a schema without throwing.
 *
 * @returns `[data, null]` when the payload fits, `[null, issues]` when it does not.
 */
export function parseSchema<Schema extends z.ZodType>(
  schema: Schema,
  payload: unknown,
): [z.infer<Schema>, null] | [null, string[]] {
  const parsed = schema.safeParse(payload);

  if (parsed.success) {
    return [parsed.data, null];
  }

  return [null, parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`)];
}
