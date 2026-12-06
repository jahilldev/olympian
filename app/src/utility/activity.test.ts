import { describe, expect, it } from 'vitest';
import { APPROVAL_LABELS, type ActivityEntry } from '../model';
import { activityLink, activityStanding, activityTitle } from './activity';

function entry(overrides: Partial<ActivityEntry>): ActivityEntry {
  return {
    id: 'a',
    at: '2026-12-06T09:00:00.000Z',
    sessionId: 'api_1',
    jobId: null,
    service: 'notebook',
    action: 'add_note',
    detail: 'buy milk',
    approval: null,
    outcome: 'completed',
    error: null,
    ...overrides,
  };
}

describe('an activity entry', () => {
  it('names the service and its tool, or a command', () => {
    expect(activityTitle(entry({}))).toBe('notebook · add_note');
    expect(activityTitle(entry({ service: null, action: 'command' }))).toBe(
      'A command on this machine',
    );
  });

  it('says how it went, and how it was answered when it asked', () => {
    expect(activityStanding(entry({}))).toBe('Done without asking');
    expect(activityStanding(entry({ approval: 'once' }))).toBe(APPROVAL_LABELS.once);
    expect(activityStanding(entry({ approval: 'deny', outcome: 'denied' }))).toBe('Denied');
    expect(activityStanding(entry({ outcome: 'failed' }))).toBe('Failed');
    expect(activityStanding(entry({ outcome: 'started' }))).toBe('Under way');
  });

  it('leads to its chat, or to the scheduled task whose run did it', () => {
    expect(activityLink(entry({}))?.href).toBe('/chat/api_1');
    expect(activityLink(entry({ sessionId: null, jobId: 'job-1' }))?.href).toBe('/schedule/job-1');
    expect(activityLink(entry({ sessionId: null }))).toBeNull();
  });
});
