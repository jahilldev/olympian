import type { z } from 'zod';
import type {
  connectionCreateSchema,
  connectionSchema,
  connectionSuggestionSchema,
  connectionUpdateSchema,
  signInSchema,
  signInStartSchema,
  storedConnectionsSchema,
  toolUseSchema,
  usedInSchema,
} from './connections.schema.js';

export type Connection = z.infer<typeof connectionSchema>;

export type ConnectionCreateInput = z.infer<typeof connectionCreateSchema>;

export type ConnectionUpdateInput = z.infer<typeof connectionUpdateSchema>;

export type ConnectionSuggestion = z.infer<typeof connectionSuggestionSchema>;

/** A registered client as a sign-in uses it: with the port its return address names. */
export interface SignInClient {
  id: string;
  secret: string;
  redirectPort: number;
}

export type SignInStartInput = z.infer<typeof signInStartSchema>;

export type SignIn = z.infer<typeof signInSchema>;

/** How a sign-in ended: allowed, or why not. */
export type SignInOutcome = { approved: true } | { approved: false; error: string };

export type StoredConnection = z.infer<typeof storedConnectionsSchema>[number];

export type UsedIn = z.infer<typeof usedInSchema>;

export type ToolUseInput = z.infer<typeof toolUseSchema>;

/** Whether a tool may be used where it was reached for, and what the assistant is told when not. */
export interface ToolUseVerdict {
  allowed: boolean;
  message: string | null;
}

/** Whether a question a service asked before a tool that only reads is answered for the person. */
export interface ReadQuestionVerdict {
  answered: boolean;
}

/** The changes to a connection that Hermes has to be restarted to learn of. */
export const RESTARTING_CHANGES = ['askFirst', 'enabled'] as const;

/** How a service answered when asked to start an MCP session. */
export type ProbeOutcome = 'reachable' | 'refused' | 'unreachable';

export const CONNECTIONS_FILE = 'connections.json';

/** Writes the connections into the profile's config; `setup.sh` runs the same script. Relative to `api/`. */
export const APPLY_SCRIPT = '../scripts/apply-connections.mjs';

export const PROFILE_CONFIG_FILE = 'config.yaml';

export const DEFAULT_GATEWAY_UNIT = 'hermes-gateway-olympian.service';

export const PROBE_TIMEOUT_MS = 10_000;

export const MCP_PROTOCOL_VERSION = '2025-06-18';

export const REFUSED_STATUSES = [401, 403];

/**
 * How Hermes' catalogue says a service is connected. One that wants a client or keys entered at
 * a terminal first is neither of these, and is not suggested.
 */
export const CATALOGUE_NO_SIGN_IN = 'none';

export const CATALOGUE_SIGN_IN = 'oauth';

export const SIGN_IN_FAILED = 'The sign-in ended without an answer';

/** How often a finished sign-in looks again for a moment when no reply is being written. */
export const SIGN_IN_QUIET_POLL_MS = 3000;

/**
 * Services Hermes' catalogue leaves out that connect with a token. Hermes omits GitHub because
 * its sign-in needs an app registered per host; a personal access token needs none.
 */
export const TOKEN_SUGGESTIONS: ConnectionSuggestion[] = [
  {
    name: 'github',
    description: 'Repositories, issues, pull requests and releases.',
    url: 'https://api.githubcopilot.com/mcp/',
    tokenHint: 'A personal access token, from GitHub → Settings → Developer settings',
    signIn: false,
    client: null,
  },
];

/**
 * The port a sign-in with a registered client returns to. Such a service matches the return
 * address exactly against the one registered, so it cannot be a port chosen at the time.
 */
export const SIGN_IN_REDIRECT_PORT = 8976;

/** `localhost`, since Google refuses an IP address as a web client's return address. */
export const SIGN_IN_REDIRECT_URI = `http://localhost:${SIGN_IN_REDIRECT_PORT}/callback`;

const GOOGLE_CLIENT = {
  setupUrl:
    'https://console.cloud.google.com/auth/overview/personal?apis=ws,wsmcp&clientType=web&isAgent=true',
  redirectUri: SIGN_IN_REDIRECT_URI,
};

/**
 * Google's own servers for mail and calendar. Google registers no client by itself, so the
 * person makes one in its console, once, and both services can share it. What each asks for at
 * the sign-in is what Google's server says its tools need.
 */
export const OWN_CLIENT_SERVICES: ConnectionSuggestion[] = [
  {
    name: 'gmail',
    description: 'Your mail: search and read it, draft, send, label and tidy.',
    url: 'https://gmailmcp.googleapis.com/mcp/v1',
    tokenHint: null,
    signIn: true,
    client: GOOGLE_CLIENT,
  },
  {
    name: 'google-calendar',
    description: 'Your calendar: what is on, free time, and making or changing events.',
    url: 'https://calendarmcp.googleapis.com/mcp/v1',
    tokenHint: null,
    signIn: true,
    client: GOOGLE_CLIENT,
  },
];

/**
 * The addresses Hermes must speak the newer, stateless MCP to. Google's servers answer the older
 * handshake too, so Hermes settles on it, but they only ask for the confirmation their tools
 * that read content need of a client that sends what it can do with every request.
 */
export const STATELESS_URLS = OWN_CLIENT_SERVICES.map((service) => service.url);

/** The environment variable the plugin's `sign-in` command reads a client's secret from. */
export const CLIENT_SECRET_VARIABLE = 'OLYMPIAN_OAUTH_CLIENT_SECRET';

export const OWN_CLIENT_MISSING =
  'That service needs a client ID and secret from its one-time setup. Pick it from the suggestions.';

export const PROBE_FAILURES: Record<Exclude<ProbeOutcome, 'reachable'>, string> = {
  refused: 'That service refused the request. Check the token.',
  unreachable: 'Nothing answered at that address as an MCP server.',
};
