import type { StoredStats } from './usage.model.js';

/** The sum of what each chat's replies were charged, for the chats that were charged at all. */
export function sessionCosts(stats: StoredStats): Record<string, number> {
  const costs: Record<string, number> = {};

  for (const [sessionId, replies] of Object.entries(stats)) {
    const charges = Object.values(replies).flatMap((reply) => reply.cost ?? []);

    if (charges.length > 0) {
      costs[sessionId] = charges.reduce((total, charge) => total + charge, 0);
    }
  }

  return costs;
}
