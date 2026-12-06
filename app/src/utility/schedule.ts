import type { Job } from '../model';
import { projectAddress } from './projects';

/** The address that starts a new task, in a project when one is given. */
export function newJobAddress(projectId: string | null): string {
  return projectId ? `/schedule/new?project=${encodeURIComponent(projectId)}` : '/schedule/new';
}

/** The address that starts a new watch, in a project when one is given. */
export function newWatchAddress(projectId: string | null): string {
  return projectId ? `/schedule/watch?project=${encodeURIComponent(projectId)}` : '/schedule/watch';
}

/** Where a saved task or watch is listed: its project's schedule, else the schedule of everything. */
export function scheduleAddress(projectId: string | null | undefined): string {
  return projectId ? projectAddress(projectId, 'schedule') : '/schedule';
}

export function projectJobs(jobs: Job[], projectId: string): Job[] {
  return jobs.filter((job) => job.projectId === projectId);
}
