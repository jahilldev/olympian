import { describe, expect, it } from 'vitest';
import type { Flow, FlowHandover, FlowRun, FlowStep, Job, Session } from '../model';
import {
  elapsed,
  emptyFlow,
  flowActivity,
  handoverChoices,
  handoverEnding,
  handoverLine,
  hookAddress,
  isCompleteFlow,
  runLine,
  runProgress,
  runStanding,
  triggerOfType,
  triggerSummary,
  withHandover,
  withStepAdded,
  withStepMoved,
  withStepPlaced,
  withoutFlowRuns,
} from './flows';

const steps: FlowStep[] = [
  {
    id: 'a',
    name: 'Score',
    prompt: 'Score each listing.',
    mode: 'thorough',
    model: null,
    fallbackModel: null,
    continueIf: null,
  },
  {
    id: 'b',
    name: 'Shortlist',
    prompt: 'Pick three.',
    mode: 'quick',
    model: null,
    fallbackModel: null,
    continueIf: null,
  },
];

function run(overrides: Partial<FlowRun> = {}): FlowRun {
  return {
    id: 'run-1',
    flowId: 'flow-1',
    status: 'running',
    startedBy: 'By hand',
    queuedAt: '2026-12-06T09:00:00.000Z',
    startedAt: '2026-12-06T09:00:00.000Z',
    finishedAt: null,
    sessionId: 'api_1',
    error: null,
    endedEarly: null,
    steps: [
      {
        stepId: 'a',
        name: 'Score',
        status: 'done',
        startedAt: null,
        finishedAt: null,
        output: 'x',
        fellBack: false,
      },
      {
        stepId: 'b',
        name: 'Shortlist',
        status: 'running',
        startedAt: null,
        finishedAt: null,
        output: null,
        fellBack: false,
      },
    ],
    files: [],
    depth: 0,
    handovers: [],
    ...overrides,
  };
}

function flow(overrides: Partial<Flow> = {}): Flow {
  return {
    ...emptyFlow(null),
    name: 'Property shortlist',
    steps,
    id: 'flow-1',
    paused: false,
    createdAt: '2026-12-06T08:00:00.000Z',
    latestRun: null,
    sessionIds: [],
    runCosts: {},
    monthCost: null,
    ...overrides,
  };
}

function job(overrides: Partial<Job>): Job {
  return {
    id: 'aaaaaaaaaaaa',
    name: 'New listings',
    prompt: '',
    schedule: 'every 1h',
    paused: false,
    nextRunAt: null,
    lastRunAt: null,
    lastStatus: null,
    lastError: null,
    repeat: null,
    runsCompleted: 0,
    skills: [],
    model: null,
    running: false,
    starting: false,
    watch: null,
    projectId: null,
    runSessionId: null,
    ...overrides,
  };
}

describe('isCompleteFlow', () => {
  it('wants a name, and a name and words for every step', () => {
    expect(isCompleteFlow(emptyFlow(null))).toBe(false);
    expect(isCompleteFlow({ ...emptyFlow(null), name: 'Digest', steps })).toBe(true);
    expect(isCompleteFlow({ ...emptyFlow(null), name: 'Digest', steps: [] })).toBe(false);
  });
});

describe('withStepAdded and withStepMoved', () => {
  const added: FlowStep = {
    id: 'c',
    name: '',
    prompt: '',
    mode: 'thorough',
    model: null,
    fallbackModel: null,
    continueIf: null,
  };

  it('adds a step after a place, or first', () => {
    expect(withStepAdded(steps, 0, added).map((step) => step.id)).toEqual(['a', 'c', 'b']);
    expect(withStepAdded(steps, -1, added).map((step) => step.id)).toEqual(['c', 'a', 'b']);
  });

  it('moves a step a place, and leaves one that is already at that end', () => {
    expect(withStepMoved(steps, 'b', 'earlier').map((step) => step.id)).toEqual(['b', 'a']);
    expect(withStepMoved(steps, 'b', 'later')).toBe(steps);
  });
});

describe('triggerSummary', () => {
  it('says what starts the flow', () => {
    const trigger = { type: 'job' as const, jobId: 'aaaaaaaaaaaa' };

    expect(triggerSummary({ type: 'manual' }, [])).toBe('Started by hand');
    expect(triggerSummary(trigger, [job({})])).toBe('After “New listings” runs');
    expect(triggerSummary(trigger, [job({ watch: 'flats' })])).toBe('When “New listings” changes');
    expect(triggerSummary(trigger, [])).toBe('Its task or watch is gone');
    expect(triggerSummary({ type: 'release', repository: 'acme/tool' }, [])).toBe(
      'When acme/tool publishes a release',
    );
    expect(triggerSummary({ type: 'hook', key: 'k' }, [])).toBe('When its address is called');
  });
});

describe('triggerOfType', () => {
  const defaults = { jobId: 'aaaaaaaaaaaa', hookKey: 'k' };

  it('keeps what was set when the same way is picked again', () => {
    const release = { type: 'release' as const, repository: 'acme/tool' };

    expect(triggerOfType('release', release, defaults)).toBe(release);
  });

  it('begins each other way empty, with the first task for one a task starts', () => {
    const manual = { type: 'manual' as const };

    expect(triggerOfType('job', manual, defaults)).toEqual({ type: 'job', jobId: 'aaaaaaaaaaaa' });
    expect(triggerOfType('job', manual, { ...defaults, jobId: null })).toBe(manual);
    expect(triggerOfType('release', manual, defaults)).toEqual({ type: 'release', repository: '' });
    expect(triggerOfType('hook', manual, defaults)).toEqual({ type: 'hook', key: 'k' });
    expect(triggerOfType('manual', { type: 'hook', key: 'k' }, defaults)).toEqual(manual);
  });
});

describe('a flow that is ready to save', () => {
  it('needs a repository named as GitHub names one before a release can start it', () => {
    const flow = { ...emptyFlow(null), name: 'Notes' };

    flow.steps[0] = { ...flow.steps[0], name: 'Read', prompt: 'Read it.' };

    expect(isCompleteFlow(flow)).toBe(true);
    expect(isCompleteFlow({ ...flow, trigger: { type: 'release', repository: 'acme' } })).toBe(
      false,
    );
    expect(isCompleteFlow({ ...flow, trigger: { type: 'release', repository: 'acme/tool' } })).toBe(
      true,
    );
    expect(hookAddress('https://host.test', 'k')).toBe('https://host.test/api/flows/hooks/k');
  });
});

describe('a run in words', () => {
  it('says when a condition ended it before its last step', () => {
    const ended = run({ status: 'done', finishedAt: '2026-12-06T09:05:00.000Z' });

    expect(runLine(ended)).toMatch(/^Ran /);
    expect(runLine({ ...ended, endedEarly: 'Ended after “Look”: nothing changed.' })).toMatch(
      /^Ended early /,
    );
  });

  it('names the step it is on', () => {
    expect(runProgress(run())).toBe('Step 2 of 2 · Shortlist');
  });

  it('stands as asking while a step waits for an answer, and failed once stopped', () => {
    const asking = run();

    asking.steps[1].status = 'asking';

    expect(runStanding(asking)).toBe('asking');
    expect(runStanding(run({ status: 'stopped' }))).toBe('failed');
    expect(runStanding(run({ status: 'queued' }))).toBe('waiting');
  });
});

describe('flowActivity', () => {
  it('shows a run under way before anything else, then paused, then the last run', () => {
    expect(flowActivity(flow({ paused: true, latestRun: run() }))).toEqual({
      standing: 'running',
      line: 'Step 2 of 2 · Shortlist',
    });
    expect(flowActivity(flow({ paused: true }))).toEqual({ standing: 'idle', line: 'Paused' });
    expect(flowActivity(flow())).toEqual({ standing: 'idle', line: 'Not run yet' });
    expect(flowActivity(flow({ latestRun: run({ status: 'done' }) })).standing).toBe('done');
  });
});

describe('elapsed', () => {
  it('counts to now while unfinished', () => {
    const startedAt = '2026-12-06T09:00:00.000Z';

    expect(elapsed(startedAt, '2026-12-06T09:00:42.000Z')).toBe('42s');
    expect(elapsed(startedAt, null, new Date('2026-12-06T09:03:05.000Z').getTime())).toBe('3m 05s');
    expect(elapsed(null, null)).toBe('');
  });
});

describe('withoutFlowRuns', () => {
  it('leaves out the chats flows were run in', () => {
    const sessions = [{ id: 'api_1' }, { id: 'api_2' }] as Session[];

    expect(withoutFlowRuns(sessions, [flow({ sessionIds: ['api_1'] })])).toEqual([{ id: 'api_2' }]);
  });
});

describe('handing on to another flow', () => {
  const toDigest = { type: 'flow', flowId: 'digest', askFirst: true } as const;
  const handover: FlowHandover = {
    flowId: 'digest',
    name: 'Digest',
    status: 'asking',
    runId: null,
    note: null,
  };

  it('keeps one handover beside the other endings, or none', () => {
    const endings = withHandover([{ type: 'notify' }, toDigest], { ...toDigest, flowId: 'other' });

    expect(endings).toEqual([{ type: 'notify' }, { ...toDigest, flowId: 'other' }]);
    expect(handoverEnding(endings)?.flowId).toBe('other');
    expect(withHandover(endings, null)).toEqual([{ type: 'notify' }]);
    expect(handoverEnding([{ type: 'notify' }])).toBeNull();
  });

  it('offers every flow but the one being edited', () => {
    const flows = [flow(), flow({ id: 'digest', name: 'Digest' })];

    expect(handoverChoices(flows, 'flow-1').map((choice) => choice.id)).toEqual(['digest']);
    expect(handoverChoices(flows, null)).toHaveLength(2);
  });

  it('shows a finished run that waits for a go-ahead as asking', () => {
    const waiting = run({ status: 'done', handovers: [handover] });

    expect(runStanding(waiting)).toBe('asking');
    expect(flowActivity(flow({ latestRun: waiting }))).toEqual({
      standing: 'asking',
      line: 'Waiting for your go-ahead',
    });
  });

  it('says how a handover went', () => {
    expect(handoverLine(handover)).toBe('Start “Digest” with this result?');
    expect(handoverLine({ ...handover, status: 'started', runId: 'r' })).toBe('Started “Digest”');
    expect(handoverLine({ ...handover, status: 'failed', note: 'That flow is paused' })).toBe(
      '“Digest” was not started. That flow is paused',
    );
  });
});

describe('withStepPlaced', () => {
  const named = ['a', 'b', 'c', 'd'].map((id) => ({ ...emptyFlow(null).steps[0], id }));
  const order = (placed: { id: string }[]) => placed.map((step) => step.id).join('');

  it('puts a step in the place of the one it is dropped on, either way', () => {
    expect(order(withStepPlaced(named, 'a', 'c'))).toBe('bcad');
    expect(order(withStepPlaced(named, 'd', 'b'))).toBe('adbc');
  });

  it('changes nothing for a step dropped on itself or on nothing', () => {
    expect(withStepPlaced(named, 'b', 'b')).toBe(named);
    expect(withStepPlaced(named, 'b', 'gone')).toBe(named);
  });
});
