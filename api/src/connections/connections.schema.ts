import { z } from 'zod';

export const connectionSchema = z.object({
  name: z.string(),
  url: z.string(),
  secured: z.boolean().describe('Whether a token is sent with each request'),
});

export const connectionCreateSchema = z.object({
  name: z
    .string()
    .trim()
    .regex(/^[a-z0-9][a-z0-9_-]{0,30}$/, 'Use lower-case letters, digits, - and _')
    .describe('What the assistant knows the service as'),
  url: z.url({ protocol: /^https?$/ }).max(500),
  token: z.string().trim().min(1).max(500).optional().describe('Sent as a bearer token'),
});

/** As kept in `data/connections.json`. */
export const storedConnectionsSchema = z.array(
  z.object({ name: z.string(), url: z.string(), token: z.string().optional() }),
);
