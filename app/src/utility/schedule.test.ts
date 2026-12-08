import { describe, expect, it } from 'vitest';
import type { Job } from '../model';
import { newJobAddress, newWatchAddress, projectJobs, scheduleAddress } from './schedule';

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

describe('schedule addresses', () => {
  it('start a task or a watch in a project when one is given', () => {
    expect(newJobAddress(null)).toBe('/schedule/new');
    expect(newJobAddress('emails personal')).toBe('/schedule/new?project=emails%20personal');
    expect(newWatchAddress('work')).toBe('/schedule/watch?project=work');
  });

  it('lead back to the schedule the task is listed in', () => {
    expect(scheduleAddress(null)).toBe('/schedule');
    expect(scheduleAddress('work')).toBe('/project/work/schedule');
  });
});

describe('projectJobs', () => {
  it('keeps the tasks and watches of one project', () => {
    const jobs = [
      job({ id: 'a', projectId: 'work' }),
      job({ id: 'b' }),
      job({ id: 'c', projectId: 'home' }),
    ];

    expect(projectJobs(jobs, 'work').map(({ id }) => id)).toEqual(['a']);
  });
});
