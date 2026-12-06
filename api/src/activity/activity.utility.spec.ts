import { describe, expect, it } from 'vitest';
import { ACTIVITY_LIMIT, type ActivityEntry } from './activity.model.js';
import {
  answeredOutcome,
  blockedToolNotice,
  connectionTool,
  withEntry,
} from './activity.utility.js';

const entry: ActivityEntry = {
  id: 'a',
  at: '2026-12-06T09:00:00.000Z',
  sessionId: 'api_1',
  jobId: null,
  service: 'notebook',
  action: 'add_note',
  detail: 'buy milk',
  approval: null,
  outcome: 'started',
  error: null,
};

describe('connectionTool', () => {
  it("reads a connected service's tool, and nothing from the assistant's own", () => {
    expect(connectionTool('mcp__notebook__add_note')).toEqual({
      service: 'notebook',
      action: 'add_note',
    });
    expect(connectionTool('mcp__my-tasks__list__all')).toEqual({
      service: 'my-tasks',
      action: 'list__all',
    });
    expect(connectionTool('terminal')).toBeNull();
  });
});

describe('withEntry', () => {
  it('drops the oldest once there are more than are kept', () => {
    const full = Array.from({ length: ACTIVITY_LIMIT }, (_, index) => ({
      ...entry,
      id: String(index),
    }));
    const kept = withEntry(full, { ...entry, id: 'newest' });

    expect(kept).toHaveLength(ACTIVITY_LIMIT);
    expect(kept[0].id).toBe('1');
    expect(kept.at(-1)?.id).toBe('newest');
  });
});

describe('answeredOutcome', () => {
  it('is refused on a deny, and otherwise as it was', () => {
    expect(answeredOutcome('deny', 'started')).toBe('denied');
    expect(answeredOutcome('once', 'started')).toBe('started');
  });
});

describe('blockedToolNotice', () => {
  const blocked = { service: 'notebook', action: 'add_note', error: 'Not approved.' };

  it('names the task and gives the reason, or says what failed when none was given', () => {
    expect(blockedToolNotice(blocked, 'Morning brief')).toEqual({
      title: 'Morning brief could not use notebook',
      body: 'Not approved.',
    });
    expect(blockedToolNotice({ ...blocked, error: null }, null)).toEqual({
      title: 'A scheduled task could not use notebook',
      body: 'add_note failed.',
    });
  });
});
