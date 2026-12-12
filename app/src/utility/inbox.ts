import type { InboxItem, ProposingProject } from '../model';
import { projectAddress } from './projects';

/** What an item is waiting for, in a line. */
export function inboxTitle(item: InboxItem): string {
  if (item.kind === 'approval') {
    return 'A reply is waiting to be allowed something';
  }

  if (item.kind === 'handover') {
    return `${item.flowName} is ready to start ${item.targetName}`;
  }

  if (item.kind === 'instructions') {
    return `New instructions are proposed for ${item.projectName}`;
  }

  return `${item.flowName} failed`;
}

/** Where an item is looked at in full: its chat, its project's instructions, or its flow. */
export function inboxPath(item: InboxItem): string {
  if (item.kind === 'approval') {
    return `/chat/${item.sessionId}`;
  }

  return item.kind === 'instructions'
    ? projectAddress(item.projectId, 'instructions')
    : `/flows/${item.flowId}`;
}

/** What tells one item from another, for a list that is read again as items come and go. */
export function inboxKey(item: InboxItem): string {
  if (item.kind === 'approval') {
    return `approval:${item.sessionId}`;
  }

  if (item.kind === 'instructions') {
    return `instructions:${item.projectId}`;
  }

  return item.kind === 'handover'
    ? `handover:${item.runId}:${item.targetFlowId}`
    : `failure:${item.flowId}`;
}

/** How many items hold work up until they are answered; a failure only needs looking at. */
export function waitingCount(items: InboxItem[]): number {
  return items.filter((item) => item.kind !== 'failure').length;
}

/**
 * The chat's project while instructions proposed for it wait for approval, with the start of
 * them, which changes when a chat proposes again; null when nothing waits.
 */
export function proposingProject(
  items: InboxItem[],
  project: { id: string; name: string } | null,
): ProposingProject | null {
  const proposal = items.find(
    (item) => item.kind === 'instructions' && item.projectId === project?.id,
  );

  return project && proposal
    ? { id: project.id, name: project.name, opening: proposal.detail }
    : null;
}
