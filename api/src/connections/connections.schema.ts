import { z } from 'zod';

/** A connection is used nowhere until the person says where, so none reaches a project by accident. */
const USED_NOWHERE = { everywhere: false, general: false, projectIds: [] };

const accountSchema = z
  .string()
  .trim()
  .min(1)
  .max(40)
  .nullable()
  .describe('Whose account it is, in the words of the person; null when it was not said');

/** Where a connection may be used. One that names nowhere is used by nothing. */
export const usedInSchema = z.object({
  everywhere: z
    .boolean()
    .default(false)
    .describe('Every chat, flow and scheduled task, in projects made later too'),
  general: z.boolean().describe('Chats and scheduled tasks that are in no project'),
  projectIds: z
    .array(z.string().max(100))
    .max(200)
    .describe('The projects whose chats and flows may use it'),
});

const readsUnaskedSchema = z
  .boolean()
  .describe(
    'Whether a question the service asks before a tool that only reads is answered yes for the person',
  );

const clientSetupStepSchema = z.object({
  instruction: z.string(),
  url: z.string().nullable().describe('The page the step is done on; null when it has none'),
  copy: z.string().nullable().describe('What the step has the person paste; null when nothing'),
});

const clientSetupSchema = z
  .object({
    redirectUri: z.string().describe('The address sign-ins return to, as the steps give it'),
    singleAccount: z
      .array(clientSetupStepSchema)
      .describe('The short way to make a client, which only the account that made it can use'),
    severalAccounts: z
      .array(clientSetupStepSchema)
      .describe('The longer way, to a client every account the person adds can sign in with'),
  })
  .nullable();

export const connectionSchema = z.object({
  name: z.string(),
  url: z.string(),
  account: accountSchema,
  usedIn: usedInSchema,
  readsUnasked: readsUnaskedSchema,
  secured: z.boolean().describe('Whether a token is sent with each request'),
  askFirst: z.boolean().describe('Whether it asks before using a tool that can change something'),
  enabled: z.boolean().describe('Whether the assistant has its tools'),
  signIn: z.boolean().describe('Whether it was connected by signing in through a browser'),
  clientSetup: clientSetupSchema.describe(
    'Where a sign-in client for the service is made, for an account that needs one of its own; null when the service needs none',
  ),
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
  client: ownClientSchema
    .optional()
    .describe('Left out for another account of a service already connected with one'),
  account: accountSchema.default(null),
  usedIn: usedInSchema.default(USED_NOWHERE),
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
  account: accountSchema.default(null),
  usedIn: usedInSchema.default(USED_NOWHERE),
});

export const connectionUpdateSchema = z
  .object({
    askFirst: z.boolean(),
    enabled: z.boolean(),
    account: accountSchema,
    usedIn: usedInSchema,
    readsUnasked: readsUnaskedSchema,
  })
  .partial()
  .refine((change) => Object.keys(change).length > 0, 'Nothing to change');

export const connectionSuggestionSchema = z.object({
  name: z.string(),
  description: z.string(),
  url: z.string(),
  tokenHint: z.string().nullable().describe('Where its token comes from; null when it needs none'),
  signIn: z.boolean().describe('Whether it is connected by signing in through a browser'),
  client: clientSetupSchema.describe(
    'Set when the sign-in needs a client the person registers; null otherwise',
  ),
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
    account: accountSchema.default(null),
    usedIn: usedInSchema.default(USED_NOWHERE),
    readsUnasked: readsUnaskedSchema.default(false),
    protocol: z
      .enum(['stateless'])
      .optional()
      .describe('How Hermes must speak to it, when not in the way it tries first'),
  }),
);

/** A tool about to be used inside Hermes, as the plugin asks about it. */
export const toolUseSchema = z.object({
  toolName: z.string().min(1).max(300),
  sessionId: z.string().max(300).default('').describe('The chat the tool is used in'),
  jobId: z
    .string()
    .max(100)
    .default('')
    .describe('The scheduled job whose run uses the tool; empty in a chat'),
});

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
