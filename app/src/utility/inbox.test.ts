import { describe, expect, it } from 'vitest';
import type { InboxItem } from '../model';
import { inboxKey, inboxPath, inboxTitle, waitingCount } from './inbox';

const approval: InboxItem = {
  kind: 'approval',
  sessionId: 'api_1',
  detail: 'rm -rf build',
  choices: ['once', 'deny'],
};
const handover: InboxItem = {
  kind: 'handover',
  flowId: 'f1',
  runId: 'r1',
  targetFlowId: 'f2',
  flowName: 'Research',
  targetName: 'Write up',
  detail: 'Three findings.',
};
const failure: InboxItem = {
  kind: 'failure',
  flowId: 'f3',
  flowName: 'Digest',
  detail: 'The model stopped',
  failedAt: '2026-12-06T09:00:00.000Z',
};
const proposal: InboxItem = {
  kind: 'instructions',
  projectId: 'kitchen',
  projectName: 'Kitchen',
  detail: 'Prices in euros.',
};

describe('an inbox item', () => {
  it('says what it waits for', () => {
    expect(inboxTitle(approval)).toBe('A reply is waiting to be allowed something');
    expect(inboxTitle(handover)).toBe('Research is ready to start Write up');
    expect(inboxTitle(failure)).toBe('Digest failed');
    expect(inboxTitle(proposal)).toBe('New instructions are proposed for Kitchen');
  });

  it('opens the chat it stopped in, or its flow', () => {
    expect(inboxPath(approval)).toBe('/chat/api_1');
    expect(inboxPath(handover)).toBe('/flows/f1');
    expect(inboxPath(failure)).toBe('/flows/f3');
    expect(inboxPath(proposal)).toBe('/project/kitchen/instructions');
  });

  it('is told from the others', () => {
    expect(new Set([approval, handover, failure, proposal].map(inboxKey)).size).toBe(4);
  });

  it('counts as waiting only when it holds work up', () => {
    expect(waitingCount([approval, handover, failure])).toBe(2);
  });
});
