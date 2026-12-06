import { ACTIVITY_LIMIT } from './activity.model.js';
import type { ActivityEntry } from './activity.model.js';

/**
 * The service and the tool behind a tool's name, when a connected service provides it. Hermes
 * names such a tool `mcp__<service>__<tool>`; anything else is the assistant's own, which works
 * inside the sandbox and is not listed.
 */
export function connectionTool(toolName: string): { service: string; action: string } | null {
  const named = /^mcp__(.+?)__(.+)$/.exec(toolName);

  return named ? { service: named[1], action: named[2] } : null;
}

/** The entries with one more, the oldest dropped once there are more than are kept. */
export function withEntry(entries: ActivityEntry[], entry: ActivityEntry): ActivityEntry[] {
  return [...entries, entry].slice(-ACTIVITY_LIMIT);
}

/** How a use that was asked about ended as soon as it was answered: refused, or still to run. */
export function answeredOutcome(
  choice: NonNullable<ActivityEntry['approval']>,
  outcome: ActivityEntry['outcome'],
): ActivityEntry['outcome'] {
  return choice === 'deny' ? 'denied' : outcome;
}

/** What the phone is told when a scheduled task could not use a service. */
export function blockedToolNotice(
  blocked: { service: string; action: string; error: string | null },
  jobName: string | null,
): { title: string; body: string } {
  return {
    title: `${jobName ?? 'A scheduled task'} could not use ${blocked.service}`,
    body: blocked.error ?? `${blocked.action} failed.`,
  };
}
