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
  conditionMessage,
  conditionVerdict,
  flowRuns,
  handoverRefusal,
  hookReport,
  latestFailures,
  leadsBackToItself,
  monthCost,
  queuedRun,
  releaseReport,
  resultFileName,
  retryMessage,
  runCosts,
  runResult,
  runsPastLimit,
  stepMessage,
  waitingHandovers,
  withInterruptedRunsFailed,
  withoutHandoversTo,
} from './flows.utility.js';

const flow: StoredFlow = {
  id: 'flow-1',
  name: 'Property shortlist',
  projectId: null,
  trigger: { type: 'manual' },
  steps: [
    {
      id: 'score',
      name: 'Score',
      prompt: 'Score each listing.',
      mode: 'thorough',
      model: null,
      continueIf: null,
      fallbackModel: null,
    },
    {
      id: 'shortlist',
      name: 'Shortlist',
      prompt: 'Pick the best three.',
      mode: 'quick',
      model: null,
      continueIf: null,
      fallbackModel: null,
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

describe('what the inbox lists', () => {
  it('lists a handover that waits for a go-ahead, with the flow it belongs to', () => {
    const asking = run({
      id: 'asked',
      status: 'done',
      handovers: [
        { flowId: 'flow-2', name: 'Write up', status: 'asking', runId: null, note: null },
        { flowId: 'flow-3', name: 'File', status: 'started', runId: 'r', note: null },
      ],
    });

    expect(
      waitingHandovers([flow], [asking, run({ flowId: 'gone', handovers: asking.handovers })]),
    ).toEqual([
      {
        flowId: 'flow-1',
        runId: 'asked',
        targetFlowId: 'flow-2',
        flowName: 'Property shortlist',
        targetName: 'Write up',
        result: '',
      },
    ]);
  });

  it('lists a flow only while its newest run is the one that failed', () => {
    const failed = run({
      id: 'old',
      status: 'failed',
      error: 'The model stopped',
      queuedAt: '2026-12-06T09:00:00.000Z',
      finishedAt: '2026-12-06T09:01:00.000Z',
    });
    const rerun = run({ id: 'new', status: 'done', queuedAt: '2026-12-06T10:00:00.000Z' });

    expect(latestFailures([flow], [failed])).toEqual([
      {
        flowId: 'flow-1',
        flowName: 'Property shortlist',
        error: 'The model stopped',
        failedAt: '2026-12-06T09:01:00.000Z',
      },
    ]);
    expect(latestFailures([flow], [failed, rerun])).toEqual([]);
  });
});

describe('a condition on a step', () => {
  it('is asked for as one word and a reason', () => {
    expect(conditionMessage('the price fell')).toContain('\n\nthe price fell\n\n');
  });

  it('holds for a yes, fails for a no, and is unclear for anything else', () => {
    expect(conditionVerdict('YES. The price fell to £850.')).toEqual({
      verdict: 'holds',
      reason: 'The price fell to £850.',
    });
    expect(conditionVerdict('**No** — nothing changed.')).toEqual({
      verdict: 'fails',
      reason: 'nothing changed.',
    });
    expect(conditionVerdict('Not sure, the page did not load.').verdict).toBe('unclear');
    expect(conditionVerdict('').verdict).toBe('unclear');
  });
});

describe('retryMessage', () => {
  it('asks for the step again, whole', () => {
    expect(retryMessage('Step 1 of 2: Look.')).toMatch(/failed.*\n\nStep 1 of 2: Look\.$/s);
  });
});

describe('what a flow cost', () => {
  const queued = {
    id: 'run',
    flow,
    startedBy: 'By hand',
    queuedAt: new Date('2026-12-06T09:00:00'),
    depth: 0,
  };
  const charged = { ...queuedRun(queued), id: 'r1', sessionId: 'api_1' };
  const local = { ...queuedRun(queued), id: 'r2', sessionId: 'api_2' };
  const lastMonth = {
    ...queuedRun({ ...queued, queuedAt: new Date('2026-11-30T09:00:00') }),
    id: 'r3',
    sessionId: 'api_3',
  };
  const costs = runCosts([charged, local, lastMonth], { api_1: 0.4, api_3: 2 });

  it('reads each run from its chat, and leaves out a run that was charged nothing', () => {
    expect(costs).toEqual({ r1: 0.4, r3: 2 });
  });

  it('adds up the runs of the month, and is nothing when none was charged', () => {
    const now = new Date('2026-12-06T12:00:00');

    expect(monthCost([charged, local, lastMonth], costs, now)).toBe(0.4);
    expect(monthCost([local], costs, now)).toBeNull();
  });
});
