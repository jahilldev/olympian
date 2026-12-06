import { z } from 'zod';

export const connectionSchema = z.object({
  name: z.string(),
  url: z.string(),
  secured: z.boolean().describe('Whether a token is sent with each request'),
  askFirst: z.boolean().describe('Whether it asks before using a tool that can change something'),
  enabled: z.boolean().describe('Whether the assistant has its tools'),
});

export const connectionCreateSchema = z.object({
  name: z
    .string()
    .trim()
    .regex(/^[a-z0-9][a-z0-9_-]{0,30}$/, 'Use lower-case letters, digits, - and _')
    .describe('What the assistant knows the service as'),
  url: z.url({ protocol: /^https?$/ }).max(500),
  token: z.string().trim().min(1).max(500).optional().describe('Sent as a bearer token'),
  askFirst: z.boolean().default(true),
});

export const connectionUpdateSchema = z
  .object({ askFirst: z.boolean(), enabled: z.boolean() })
  .partial()
  .refine((change) => Object.keys(change).length > 0, 'Nothing to change');

export const connectionSuggestionSchema = z.object({
  name: z.string(),
  description: z.string(),
  url: z.string(),
  tokenHint: z.string().nullable().describe('Where its token comes from; null when it needs none'),
});

/** As kept in `data/connections.json`. One saved before the switches existed has neither. */
export const storedConnectionsSchema = z.array(
  z.object({
    name: z.string(),
    url: z.string(),
    token: z.string().optional(),
    askFirst: z.boolean().default(true),
    enabled: z.boolean().default(true),
  }),
);

/** What the plugin's `connectors` command prints: Hermes' own catalogue of services. */
export const hermesCatalogueSchema = z.object({
  entries: z.array(
    z.object({ name: z.string(), description: z.string(), url: z.string(), auth: z.string() }),
  ),
});
