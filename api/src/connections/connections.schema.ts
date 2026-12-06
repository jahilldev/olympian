import { z } from 'zod';

export const connectionSchema = z.object({
  name: z.string(),
  url: z.string(),
  secured: z.boolean().describe('Whether a token is sent with each request'),
  askFirst: z.boolean().describe('Whether it asks before using a tool that can change something'),
  enabled: z.boolean().describe('Whether the assistant has its tools'),
  signIn: z.boolean().describe('Whether it was connected by signing in through a browser'),
});

const connectionNameSchema = z
  .string()
  .trim()
  .regex(/^[a-z0-9][a-z0-9_-]{0,30}$/, 'Use lower-case letters, digits, - and _')
  .describe('What the assistant knows the service as');

const connectionUrlSchema = z.url({ protocol: /^https?$/ }).max(500);

/** A sign-in client registered with the service by hand, for one that will not register Hermes itself. */
export const ownClientSchema = z.object({
  id: z.string().trim().min(1).max(300),
  secret: z.string().trim().min(1).max(300),
});

export const signInStartSchema = z.object({
  name: connectionNameSchema,
  url: connectionUrlSchema,
  askFirst: z.boolean().default(true),
  client: ownClientSchema.optional(),
});

export const signInSchema = z.object({
  name: z.string(),
  authUrl: z.string().nullable().describe('The page to sign in on; null when none is needed'),
  status: z.enum(['pending', 'approved', 'failed']),
  error: z.string().nullable(),
});

export const signInRedirectSchema = z.object({
  url: z
    .string()
    .trim()
    .min(1)
    .max(4000)
    .describe('The address the browser was sent back to, when it could not reach this machine'),
});

export const connectionCreateSchema = z.object({
  name: connectionNameSchema,
  url: connectionUrlSchema,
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
  signIn: z.boolean().describe('Whether it is connected by signing in through a browser'),
  client: z
    .object({
      setupUrl: z.string().describe('The page where the client is made'),
      redirectUri: z.string().describe('The address to give that page as where sign-ins return'),
    })
    .nullable()
    .describe('Set when the sign-in needs a client the person registers; null otherwise'),
});

/** As kept in `data/connections.json`. One saved before the switches existed has neither. */
export const storedConnectionsSchema = z.array(
  z.object({
    name: z.string(),
    url: z.string(),
    token: z.string().optional(),
    askFirst: z.boolean().default(true),
    enabled: z.boolean().default(true),
    signIn: z.boolean().default(false),
    client: ownClientSchema.optional(),
  }),
);

/** What the plugin's `connectors` command prints: Hermes' own catalogue of services. */
/** A line the plugin's `sign-in` command prints: the page to open, a paste it refused, or how it ended. */
export const hermesSignInLineSchema = z.object({
  auth_url: z.string().optional(),
  status: z.string().optional(),
  error: z.string().optional(),
  refused: z.string().optional(),
});

export const hermesCatalogueSchema = z.object({
  entries: z.array(
    z.object({ name: z.string(), description: z.string(), url: z.string(), auth: z.string() }),
  ),
});
