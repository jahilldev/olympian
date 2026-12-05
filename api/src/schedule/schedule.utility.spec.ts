import { describe, expect, it } from 'vitest';
import type { Job } from './schedule.model.js';
import {
  jobsRunSince,
  runFileName,
  runResponse,
  runTimeFromFileName,
  toJob,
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
