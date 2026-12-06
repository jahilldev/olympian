import type { ConnectionSuggestion } from './connections.model.js';

/**
 * Whether the service at an address only lets in a client the person has registered with it. Such
 * a service answers a stranger's first questions, so it looks as if it needs nothing.
 */
export function needsOwnClient(url: string, ownClientServices: ConnectionSuggestion[]): boolean {
  const address = url.replace(/\/+$/, '');

  return ownClientServices.some((service) => service.url === address);
}
