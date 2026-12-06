import type { ConnectionSuggestion, StoredConnection, UsedIn } from './connections.model.js';

/**
 * Whether the service at an address only lets in a client the person has registered with it. Such
 * a service answers a stranger's first questions, so it looks as if it needs nothing.
 */
export function needsOwnClient(url: string, ownClientServices: ConnectionSuggestion[]): boolean {
  return clientSetup(url, ownClientServices) !== null;
}

/** Where a sign-in client for the service at this address is made; null when it needs none. */
export function clientSetup(
  url: string,
  ownClientServices: ConnectionSuggestion[],
): ConnectionSuggestion['client'] {
  const address = url.replace(/\/+$/, '');

  return ownClientServices.find((service) => service.url === address)?.client ?? null;
}

/**
 * The registered client another account of the same service signed in with, for a second
 * account that brings none of its own. A client can be tied to the one account that made it, as
 * Google's personal ones are, and then the second account has to bring its own.
 */
export function sharedClient(
  url: string,
  storedConnections: StoredConnection[],
): StoredConnection['client'] {
  return storedConnections.find((stored) => stored.url === url && stored.client)?.client;
}

/**
 * The connection a tool belongs to; undefined for a tool of the assistant's own. Hermes names a
 * service's tool `mcp__<service>__<tool>` with every character outside letters, digits and `_`
 * in the service's name turned into `_`. The longest name that fits wins, so `gmail_work` is
 * never taken for `gmail`.
 */
export function toolConnection(
  toolName: string,
  storedConnections: StoredConnection[],
): StoredConnection | undefined {
  return storedConnections
    .filter((stored) => toolName.startsWith(`mcp__${stored.name.replace(/[^A-Za-z0-9_]/g, '_')}__`))
    .sort((longer, shorter) => shorter.name.length - longer.name.length)[0];
}

/**
 * Whether a connection may be used in a project's chat, or outside any project when it is null.
 * One that is used everywhere is, wherever that is.
 */
export function mayUse(usedIn: UsedIn, projectId: string | null): boolean {
  if (usedIn.everywhere) {
    return true;
  }

  return projectId === null ? usedIn.general : usedIn.projectIds.includes(projectId);
}

/**
 * What the assistant is told when it reaches for a connection that is not allowed where it is.
 * It names the accounts of the same service that are, so it uses one of those and does not give up.
 */
export function refusalMessage(connectionName: string, allowedNames: string[]): string {
  const refusal = `The connection "${connectionName}" is not allowed in this chat, so nothing was done.`;

  if (allowedNames.length === 0) {
    return `${refusal} No other account of this service is allowed here either. Tell the person: they choose where each connection is used in Settings, under Connections.`;
  }

  return `${refusal} Use ${allowedNames.map((name) => `"${name}"`).join(' or ')} here instead.`;
}

/**
 * The connections as Hermes is told of them: each with the way it must be spoken to, when its
 * address is one that needs the newer protocol.
 */
export function withProtocols(
  storedConnections: StoredConnection[],
  statelessUrls: string[],
): StoredConnection[] {
  return storedConnections.map((stored) =>
    statelessUrls.includes(stored.url) ? { ...stored, protocol: 'stateless' } : stored,
  );
}
