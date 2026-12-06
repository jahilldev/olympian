import { APPROVAL_LABELS, type ActivityEntry } from '../model';

/** What was done, in a line: the service and its tool, or a command on this machine. */
export function activityTitle(entry: ActivityEntry): string {
  return entry.service === null
    ? 'A command on this machine'
    : `${entry.service} · ${entry.action}`;
}

/**
 * How it went, in a few words: refused, failed, still going, or done, and for one that asked
 * first, how it was answered.
 */
export function activityStanding(entry: ActivityEntry): string {
  if (entry.outcome === 'denied') {
    return 'Denied';
  }

  if (entry.outcome === 'failed') {
    return 'Failed';
  }

  if (entry.outcome === 'started') {
    return 'Under way';
  }

  return entry.approval ? APPROVAL_LABELS[entry.approval] : 'Done without asking';
}

/** Where an entry leads: the chat it happened in, or the scheduled task whose run did it. */
export function activityLink(entry: ActivityEntry): { href: string; label: string } | null {
  if (entry.sessionId !== null) {
    return { href: `/chat/${entry.sessionId}`, label: 'Open the chat' };
  }

  return entry.jobId === null
    ? null
    : { href: `/schedule/${entry.jobId}`, label: 'Open the scheduled task' };
}
