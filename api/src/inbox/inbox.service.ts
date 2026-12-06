import { Injectable } from '@nestjs/common';
import { ChatService } from '../chat/chat.service.js';
import { FlowsService } from '../flows/flows.service.js';
import { INBOX_DETAIL_LENGTH, type Inbox, type InboxItem } from './inbox.model.js';

/**
 * What waits on the person, gathered from the modules that own each kind: a reply stopped for
 * permission, a flow waiting for a go-ahead, a flow whose newest run failed. Nothing is kept
 * here; an item goes when what it stands for is answered or put right.
 */
@Injectable()
export class InboxService {
  constructor(
    private readonly chat: ChatService,
    private readonly flows: FlowsService,
  ) {}

  /** Everything waiting: what holds work up first, then what only needs looking at. */
  async read(): Promise<Inbox> {
    const [handovers, failures] = await Promise.all([
      this.flows.waitingHandovers(),
      this.flows.latestFailures(),
    ]);
    const approvals: InboxItem[] = this.chat
      .waitingApprovals()
      .map((approval) => ({ kind: 'approval', ...approval }));

    return {
      items: [
        ...approvals,
        ...handovers.map(({ result, ...handover }): InboxItem => ({
          kind: 'handover',
          ...handover,
          detail: result.slice(0, INBOX_DETAIL_LENGTH),
        })),
        ...failures.map(({ error, ...failure }): InboxItem => ({
          kind: 'failure',
          ...failure,
          detail: error.slice(0, INBOX_DETAIL_LENGTH),
        })),
      ],
    };
  }
}
