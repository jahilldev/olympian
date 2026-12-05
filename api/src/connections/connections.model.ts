import type { z } from 'zod';
import type {
  connectionCreateSchema,
  connectionSchema,
  storedConnectionsSchema,
} from './connections.schema.js';

export type Connection = z.infer<typeof connectionSchema>;

export type ConnectionCreateInput = z.infer<typeof connectionCreateSchema>;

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

export const PROBE_FAILURES: Record<Exclude<ProbeOutcome, 'reachable'>, string> = {
  refused: 'That service refused the request. Check the token.',
  unreachable: 'Nothing answered at that address as an MCP server.',
};
