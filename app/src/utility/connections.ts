import type { Connection, ConnectionService, ConnectionSuggestion } from '../model';
import { CONNECTION_NAME_LENGTH } from '../model';

/**
 * The suggested services to show: the first few until something is typed, then every one whose
 * name or description has what was typed.
 */
export function shownSuggestions(
  suggestions: ConnectionSuggestion[],
  search: string,
  limit: number,
): ConnectionSuggestion[] {
  const sought = search.trim().toLowerCase();

  if (!sought) {
    return suggestions.slice(0, limit);
  }

  return suggestions.filter((suggestion) =>
    `${suggestion.name} ${suggestion.description}`.toLowerCase().includes(sought),
  );
}

/** How a suggested service is connected, in a few words; null when an address is all it takes. */
export function suggestionNeeds(suggestion: ConnectionSuggestion): string | null {
  if (suggestion.client) {
    return 'Sign in, after a one-time setup';
  }

  if (suggestion.signIn) {
    return 'Sign in';
  }

  return suggestion.tokenHint ? 'Needs a token' : null;
}

/**
 * The connections as the services they are accounts of: every connection at one address is one
 * account of that service. A service is called what its first account is known as.
 */
export function connectionServices(connections: Connection[]): ConnectionService[] {
  const services = new Map<string, ConnectionService>();

  for (const connection of connections) {
    const service = services.get(connection.url) ?? {
      name: connection.name,
      url: connection.url,
      accounts: [],
    };

    services.set(connection.url, { ...service, accounts: [...service.accounts, connection] });
  }

  return [...services.values()];
}

/** What an account is called on screen: as the person named it, else by where it stands. */
export function accountLabel(connection: Connection, position: number): string {
  return connection.account ?? `Account ${position + 1}`;
}

/**
 * What the assistant knows a new account as: the service and the account's name, in the letters
 * a connection's name may have, with a number when another connection already has that.
 */
export function accountConnectionName(
  serviceName: string,
  account: string,
  takenNames: string[],
): string {
  const accountPart = account
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const baseName = `${serviceName}-${accountPart || 'account'}`.slice(
    0,
    CONNECTION_NAME_LENGTH - 3,
  );
  let name = baseName;

  for (let attempt = 2; takenNames.includes(name); attempt += 1) {
    name = `${baseName}-${attempt}`;
  }

  return name;
}

/**
 * Where a connection is used once one place is switched: a project by its id, or chats outside
 * any project when the place is null.
 */
export function usedInToggled(
  usedIn: Connection['usedIn'],
  projectId: string | null,
): Connection['usedIn'] {
  if (projectId === null) {
    return { ...usedIn, general: !usedIn.general };
  }

  return {
    ...usedIn,
    projectIds: usedIn.projectIds.includes(projectId)
      ? usedIn.projectIds.filter((usedProjectId) => usedProjectId !== projectId)
      : [...usedIn.projectIds, projectId],
  };
}

/** Whether a connection is used anywhere that still exists: a project that was ended does not count. */
export function usedSomewhere(usedIn: Connection['usedIn'], projectIds: string[]): boolean {
  return (
    usedIn.everywhere ||
    usedIn.general ||
    usedIn.projectIds.some((projectId) => projectIds.includes(projectId))
  );
}
