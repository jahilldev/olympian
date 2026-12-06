import type { z } from 'zod';
import type {
  connectionCreateSchema,
  connectionSchema,
  connectionSuggestionSchema,
  connectionUpdateSchema,
  signInSchema,
  signInStartSchema,
  storedConnectionsSchema,
} from './connections.schema.js';

export type Connection = z.infer<typeof connectionSchema>;

export type ConnectionCreateInput = z.infer<typeof connectionCreateSchema>;

export type ConnectionUpdateInput = z.infer<typeof connectionUpdateSchema>;

export type ConnectionSuggestion = z.infer<typeof connectionSuggestionSchema>;

export type SignInStartInput = z.infer<typeof signInStartSchema>;

export type SignIn = z.infer<typeof signInSchema>;

/** How a sign-in ended: allowed, or why not. */
export type SignInOutcome = { approved: true } | { approved: false; error: string };

export type StoredConnection = z.infer<typeof storedConnectionsSchema>[number];

/** How a service answered when asked to start an MCP session. */
export type ProbeOutcome = 'reachable' | 'refused' | 'unreachable';

export const CONNECTIONS_FILE = 'connections.json';

/** Writes the connections into the profile's config; `setup.sh` runs the same script. Relative to `api/`. */
export const APPLY_SCRIPT = '../scripts/apply-connections.mjs';

export const PROFILE_CONFIG_FILE = 'config.yaml';

export const DEFAULT_GATEWAY_UNIT = 'hermes-gateway-achilles.service';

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
  },
];

export const PROBE_FAILURES: Record<Exclude<ProbeOutcome, 'reachable'>, string> = {
  refused: 'That service refused the request. Check the token.',
  unreachable: 'Nothing answered at that address as an MCP server.',
};
