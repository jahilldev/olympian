import { describe, expect, it } from 'vitest';
import { WATCH_NAME_LENGTH, type Job } from './schedule.model.js';
import {
  jobsRunSince,
  runFileName,
  runResponse,
  runTimeFromFileName,
  toJob,
  watchName,
  watchOutcome,
  watchPrompt,
  watchStateFileName,
  watchSubject,
} from './schedule.utility.js';

function job(overrides: Partial<Job>): Job {
  return {
    id: 'aaaaaaaaaaaa',
    name: 'Morning news',
    prompt: 'Summarise the news',
    schedule: 'every day 8am',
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

describe('jobsRunSince', () => {
  it('counts a job whose last run changed', () => {
    const lastRunByJob = new Map([['aaaaaaaaaaaa', '2026-12-04T08:00:00']]);
    const ranAgain = job({ lastRunAt: '2026-12-05T08:00:00' });

    expect(jobsRunSince(lastRunByJob, [ranAgain])).toEqual([ranAgain]);
  });

  it('counts the first run of a job already being watched', () => {
    const lastRunByJob = new Map([['aaaaaaaaaaaa', null]]);

    expect(jobsRunSince(lastRunByJob, [job({ lastRunAt: '2026-12-05T08:00:00' })])).toHaveLength(1);
  });

  it('does not count a job seen for the first time, or one that has not run again', () => {
    const lastRunByJob = new Map([['bbbbbbbbbbbb', '2026-12-05T08:00:00']]);

    expect(
      jobsRunSince(lastRunByJob, [
        job({ lastRunAt: '2026-12-05T08:00:00' }),
        job({ id: 'bbbbbbbbbbbb', lastRunAt: '2026-12-05T08:00:00' }),
      ]),
    ).toEqual([]);
  });
});

describe('toJob', () => {
  it('says a job is running only once its run has started', () => {
    expect(toJob({ id: 'a', live_execution: { status: 'running' } }).running).toBe(true);
    expect(toJob({ id: 'a', live_execution: { status: 'claimed' } }).running).toBe(false);
    expect(toJob({ id: 'a' }).running).toBe(false);
  });

  it('says a job is starting from a run being asked for until the run begins', () => {
    const asked = '2026-12-08T00:59:55+00:00';

    expect(toJob({ id: 'a', manual_run_at: asked, next_run_at: asked }).starting).toBe(true);
    expect(
      toJob({ id: 'a', manual_run_at: asked, next_run_at: '2026-12-08T07:00:00+00:00' }).starting,
    ).toBe(false);
    expect(toJob({ id: 'a', next_run_at: asked }).starting).toBe(false);
  });

  it('reads a paused state or a disabled job as paused', () => {
    expect(toJob({ id: 'a', state: 'paused' }).paused).toBe(true);
    expect(toJob({ id: 'a', enabled: false, state: 'scheduled' }).paused).toBe(true);
    expect(toJob({ id: 'a', enabled: true, state: 'scheduled' }).paused).toBe(false);
  });
});

describe('runTimeFromFileName', () => {
  it('reads the time Hermes puts in an output file name', () => {
    expect(runTimeFromFileName('2026-12-05_09-00-03.md')).toBe('2026-12-05T09:00:03');
    expect(runTimeFromFileName('.output_tmp')).toBeNull();
  });
});

describe('runFileName', () => {
  it('names the file of a run, and nothing for a time that could be a path', () => {
    expect(runFileName('2026-12-05T09:00:03')).toBe('2026-12-05_09-00-03.md');
    expect(runFileName('../../etc/passwd')).toBeNull();
  });
});

describe('runResponse', () => {
  it('keeps only what the assistant replied', () => {
    const outputFile = [
      '# Cron Job: Morning news',
      '## Prompt',
      'Summarise the news',
      '## Response',
      '',
      'Three stories today.',
      '',
    ].join('\n');

    expect(runResponse(outputFile)).toBe('Three stories today.');
  });

  it('shows a file without the layout as it is', () => {
    expect(runResponse('Yesterday\n')).toBe('Yesterday');
  });
});

describe('watchPrompt and watchSubject', () => {
  it('reads back what a watch was asked to watch', () => {
    const prompt = watchPrompt('The price of\nthe Fuji X100VI', '/workspace/watches/fuji.md');

    expect(watchSubject(prompt)).toBe('The price of the Fuji X100VI');
    expect(prompt).toContain('/workspace/watches/fuji.md');
  });

  it('finds no subject in an ordinary task', () => {
    expect(watchSubject('Summarise the news')).toBeNull();
  });
});

describe('watchOutcome', () => {
  it('finds nothing new in a reply that says so', () => {
    expect(watchOutcome('**NO CHANGE**\n\nStill £1,599.')).toEqual({ changed: false });
  });

  it('reads the word Hermes teaches its jobs for nothing to report as no change', () => {
    expect(watchOutcome('[SILENT]')).toEqual({ changed: false });
  });

  it('takes the change from the line that names it', () => {
    expect(watchOutcome('CHANGED: The price fell to £1,499.\n\nSeen at example.com')).toEqual({
      changed: true,
      summary: 'The price fell to £1,499.',
    });
  });

  it('counts a reply in neither form as a change, so a run gone wrong is seen', () => {
    expect(watchOutcome('I could not reach the page.')).toEqual({
      changed: true,
      summary: 'I could not reach the page.',
    });
  });
});

describe('watchName', () => {
  it('keeps a short subject whole', () => {
    expect(watchName('Fuji X100VI price')).toBe('Fuji X100VI price');
  });

  it('cuts a long one at a word', () => {
    const name = watchName(
      'Whether the council has published the planning decision for the old mill site yet',
    );

    expect(name.endsWith('…')).toBe(true);
    expect(name.length).toBeLessThanOrEqual(WATCH_NAME_LENGTH + 1);
    expect(name).not.toMatch(/\s…$/);
  });
});

describe('watchStateFileName', () => {
  it('names a file for the subject that no other watch has', () => {
    expect(watchStateFileName('Fuji X100VI: price!', new Date(1_800_000_000_000))).toBe(
      `fuji-x100vi-price-${(1_800_000_000_000).toString(36)}.md`,
    );
  });
});
