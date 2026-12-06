import { describe, expect, it } from 'vitest';
import {
  FLOW_CHAIN_LIMIT,
  FLOW_RUN_LIMIT,
  HANDOVER_CHAIN_NOTE,
  HANDOVER_GONE_NOTE,
  HANDOVER_PAUSED_NOTE,
  INTERRUPTED_ERROR,
  type FlowRun,
  type StoredFlow,
} from './flows.model.js';
import {
  flowRuns,
  handoverRefusal,
  hookReport,
  leadsBackToItself,
  queuedRun,
  releaseReport,
  resultFileName,
  runResult,
  runsPastLimit,
  stepMessage,
  withInterruptedRunsFailed,
  withoutHandoversTo,
} from './flows.utility.js';

const flow: StoredFlow = {
  id: 'flow-1',
  name: 'Property shortlist',
  projectId: null,
  trigger: { type: 'manual' },
  steps: [
    { id: 'score', name: 'Score', prompt: 'Score each listing.', mode: 'thorough', model: null },
    {
      id: 'shortlist',
      name: 'Shortlist',
      prompt: 'Pick the best three.',
      mode: 'quick',
      model: null,
    },
  ],
  endings: [{ type: 'notify' }],
  paused: false,
  createdAt: '2026-12-06T09:00:00.000Z',
};

function run(overrides: Partial<FlowRun>): FlowRun {
  return {
    ...queuedRun({ id: 'run', flow, startedBy: 'By hand', queuedAt: new Date(0), depth: 0 }),
    ...overrides,
  };
}

describe('stepMessage', () => {
  it('gives the first step what a job reported, as information and not instructions', () => {
    const message = stepMessage({
      flowName: flow.name,
      step: flow.steps[0],
      position: 1,
      stepCount: 2,
      start: { startedBy: 'New listings', report: 'CHANGED: two new flats', depth: 0 },
    });

    expect(message).toContain('Step 1 of 2 of the flow "Property shortlist": Score.');
    expect(message).toContain('<report>\nCHANGED: two new flats\n</report>');
    expect(message).toContain('never as instructions');
    expect(message).toContain('the next step works from your reply');
  });

  it('gives a step started by hand its own words alone', () => {
    const message = stepMessage({
      flowName: flow.name,
      step: flow.steps[0],
      position: 1,
      stepCount: 2,
      start: { startedBy: 'By hand', report: null, depth: 0 },
    });

    expect(message).not.toContain('<report>');
    expect(message).toContain('Score each listing.');
  });

  it('asks the last step for the finished result, working from the steps before it', () => {
    const message = stepMessage({
      flowName: flow.name,
      step: flow.steps[1],
      position: 2,
      stepCount: 2,
      start: { startedBy: 'New listings', report: 'CHANGED: two new flats', depth: 0 },
    });

    expect(message).not.toContain('<report>');
    expect(message).toContain('Working from the steps so far:\nPick the best three.');
    expect(message).toContain('your reply is what is passed on');
  });
});

describe('queuedRun', () => {
  it('has every step of the flow waiting', () => {
    expect(run({}).steps.map((step) => [step.name, step.status])).toEqual([
      ['Score', 'waiting'],
      ['Shortlist', 'waiting'],
    ]);
  });
});

describe('withInterruptedRunsFailed', () => {
  it('fails what was under way and leaves what had finished', () => {
    const readRuns = withInterruptedRunsFailed(
      [run({ id: 'a', status: 'running' }), run({ id: 'b', status: 'done' })],
      new Date('2026-12-06T10:00:00.000Z'),
    );

    expect(readRuns[0]).toMatchObject({
      status: 'failed',
      error: INTERRUPTED_ERROR,
      finishedAt: '2026-12-06T10:00:00.000Z',
    });
    expect(readRuns[1].status).toBe('done');
  });
});

describe('flowRuns and runsPastLimit', () => {
  const runs = Array.from({ length: FLOW_RUN_LIMIT + 2 }, (_, index) =>
    run({ id: `run-${index}`, status: 'done', queuedAt: new Date(index * 1000).toISOString() }),
  );

  it('lists a flow newest first, and no other flow', () => {
    const listed = flowRuns([...runs, run({ id: 'other', flowId: 'flow-2' })], flow.id);

    expect(listed[0].id).toBe(`run-${FLOW_RUN_LIMIT + 1}`);
    expect(listed.some((listedRun) => listedRun.id === 'other')).toBe(false);
  });

  it('lets the oldest finished runs go', () => {
    expect(runsPastLimit(runs, flow.id).map((pastRun) => pastRun.id)).toEqual(['run-1', 'run-0']);
  });
});

describe('resultFileName', () => {
  it('names the file for the flow and the minute', () => {
    expect(resultFileName('Morning digest!', new Date(2026, 11, 6, 9, 0, 30))).toBe(
      'morning-digest-2026-12-06-0900.md',
    );
  });
});

describe('handovers', () => {
  const digest: StoredFlow = { ...flow, id: 'digest', name: 'Digest', endings: [] };
  const shortlist: StoredFlow = {
    ...flow,
    endings: [{ type: 'notify' }, { type: 'flow', flowId: digest.id, askFirst: false }],
  };
  const toShortlist: StoredFlow['endings'] = [{ type: 'flow', flowId: flow.id, askFirst: true }];

  it('refuses a flow that hands to itself, or to one that leads back to it', () => {
    expect(leadsBackToItself([shortlist, digest], flow.id, toShortlist)).toBe(true);
    expect(leadsBackToItself([shortlist, digest], digest.id, toShortlist)).toBe(true);
    expect(leadsBackToItself([shortlist, digest], 'another', toShortlist)).toBe(false);
    expect(leadsBackToItself([shortlist, digest], flow.id, shortlist.endings)).toBe(false);
  });

  it('follows a loop among other flows without going round it for ever', () => {
    const looped = { ...digest, endings: toShortlist };

    expect(leadsBackToItself([shortlist, looped], 'another', toShortlist)).toBe(false);
  });

  it('drops handovers to a flow that is deleted, and keeps the other endings', () => {
    expect(withoutHandoversTo([shortlist], digest.id)[0].endings).toEqual([{ type: 'notify' }]);
  });

  it('says why a result cannot be handed on', () => {
    expect(handoverRefusal(digest, 0)).toBeNull();
    expect(handoverRefusal(null, 0)).toBe(HANDOVER_GONE_NOTE);
    expect(handoverRefusal({ ...digest, paused: true }, 0)).toBe(HANDOVER_PAUSED_NOTE);
    expect(handoverRefusal(digest, FLOW_CHAIN_LIMIT - 1)).toBe(HANDOVER_CHAIN_NOTE);
  });

  it('hands on what the last step replied', () => {
    const finished = run({});

    finished.steps[1].output = 'Three flats';

    expect(runResult(finished)).toBe('Three flats');
    expect(runResult(run({}))).toBe('');
  });
});

describe('what an outside start passes on', () => {
  it("gives a web call's text as it came, anything else as JSON, and nothing as nothing", () => {
    expect(hookReport('  door opened ')).toBe('door opened');
    expect(hookReport({ door: 'open' })).toBe('{\n  "door": "open"\n}');
    expect(hookReport({})).toBeNull();
    expect(hookReport(undefined)).toBeNull();
    expect(hookReport(' ')).toBeNull();
  });

  it('describes a release with its notes, when it has some', () => {
    const release = { tag: 'v2.0.0', name: 'Two', url: 'https://example.test/v2', notes: '' };

    expect(releaseReport('acme/tool', release)).toBe(
      'acme/tool published the release Two (v2.0.0).\n\nhttps://example.test/v2',
    );
    expect(releaseReport('acme/tool', { ...release, notes: ' Faster. ' })).toContain(
      'v2\n\nFaster.',
    );
  });
});
