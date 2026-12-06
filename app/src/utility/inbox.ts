import type { InboxItem } from '../model';

/** What an item is waiting for, in a line. */
export function inboxTitle(item: InboxItem): string {
  if (item.kind === 'approval') {
    return 'A reply is waiting to be allowed something';
  }

  if (item.kind === 'handover') {
    return `${item.flowName} is ready to start ${item.targetName}`;
  }

  return `${item.flowName} failed`;
}

/** Where an item is looked at in full: the chat it stopped in, or the flow it belongs to. */
export function inboxPath(item: InboxItem): string {
  return item.kind === 'approval' ? `/chat/${item.sessionId}` : `/flows/${item.flowId}`;
}

/** What tells one item from another, for a list that is read again as items come and go. */
export function inboxKey(item: InboxItem): string {
  if (item.kind === 'approval') {
    return `approval:${item.sessionId}`;
  }

  return item.kind === 'handover'
    ? `handover:${item.runId}:${item.targetFlowId}`
    : `failure:${item.flowId}`;
}

/** How many items hold work up until they are answered; a failure only needs looking at. */
export function waitingCount(items: InboxItem[]): number {
  return items.filter((item) => item.kind !== 'failure').length;
}
