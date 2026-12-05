import {
  FAILED_STATUS,
  PAUSED_STATE,
  RUN_RESPONSE_HEADING,
  type HermesJob,
  type Job,
} from './schedule.model.js';

export function toJob(hermesJob: HermesJob): Job {
  return {
    id: hermesJob.id,
    name: hermesJob.name ?? '',
    prompt: hermesJob.prompt ?? '',
    schedule: hermesJob.schedule_display ?? '',
    paused: hermesJob.state === PAUSED_STATE || hermesJob.enabled === false,
    nextRunAt: hermesJob.next_run_at ?? null,
    lastRunAt: hermesJob.last_run_at ?? null,
    lastStatus: hermesJob.last_status ?? null,
    lastError: hermesJob.last_error ?? null,
    repeat: hermesJob.repeat?.times ?? null,
    runsCompleted: hermesJob.repeat?.completed ?? 0,
    skills: hermesJob.skills ?? [],
  };
}

/**
 * The jobs that have run since they were last seen. A job seen for the first time is not counted:
 * its last run happened before anyone was watching, and announcing it would repeat old news after
 * every restart.
 */
export function jobsRunSince(lastRunByJob: ReadonlyMap<string, string | null>, jobs: Job[]): Job[] {
  return jobs.filter((job) => {
    if (!lastRunByJob.has(job.id)) {
      return false;
    }

    return job.lastRunAt !== null && job.lastRunAt !== lastRunByJob.get(job.id);
  });
}

export function jobFailed(job: Job): boolean {
  return job.lastStatus === FAILED_STATUS;
}

/** `2026-12-05_09-00-03.md` → `2026-12-05T09:00:03`, a local time as Hermes wrote it. */
export function runTimeFromFileName(fileName: string): string | null {
  const match = /^(\d{4}-\d{2}-\d{2})_(\d{2})-(\d{2})-(\d{2})\.md$/.exec(fileName);

  return match ? `${match[1]}T${match[2]}:${match[3]}:${match[4]}` : null;
}

/** `2026-12-05T09:00:03` → `2026-12-05_09-00-03.md`, the file Hermes wrote that run to; null for anything else. */
export function runFileName(ranAt: string): string | null {
  const match = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2}):(\d{2})$/.exec(ranAt);

  return match ? `${match[1]}_${match[2]}-${match[3]}-${match[4]}.md` : null;
}

/**
 * What a run replied. Hermes writes each run's file with a header and the whole prompt before the
 * reply; a file without that layout is shown as it is.
 */
export function runResponse(outputFileText: string): string {
  const headingIndex = outputFileText.lastIndexOf(RUN_RESPONSE_HEADING);

  return headingIndex === -1
    ? outputFileText.trim()
    : outputFileText.slice(headingIndex + RUN_RESPONSE_HEADING.length).trim();
}
