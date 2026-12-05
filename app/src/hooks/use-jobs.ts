import { useCallback, useEffect, useState } from 'preact/hooks';
import { JOBS_POLL_INTERVAL_MS, type Job, type JobInput } from '../model';
import {
  createJob,
  deleteJob,
  errorMessage,
  keepJobRun,
  listJobs,
  pauseJob,
  resumeJob,
  runJobNow,
  updateJob,
} from '../service';

/** The scheduled jobs and every change that can be made to one. */
export function useJobs() {
  const [jobs, setJobs] = useState<Job[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const { data, error: listError } = await listJobs().catch((reason: unknown) => ({
      data: undefined,
      error: reason,
    }));

    if (data) {
      setJobs(data);
      setError(null);
    } else {
      setError(errorMessage(listError));
    }
  }, []);

  useEffect(() => {
    void refresh();

    const timer = setInterval(refresh, JOBS_POLL_INTERVAL_MS);

    return () => clearInterval(timer);
  }, [refresh]);

  /** Runs one change, then reloads the list; resolves true when the change was accepted. */
  const change = useCallback(
    async (request: () => Promise<{ error?: unknown }>): Promise<boolean> => {
      const { error: changeError } = await request();

      if (changeError) {
        setError(errorMessage(changeError));

        return false;
      }

      await refresh();

      return true;
    },
    [refresh],
  );

  /** Keeps a run's result as a file in the workspace; resolves its path, or null when it failed. */
  const keepRun = useCallback(async (jobId: string, ranAt: string): Promise<string | null> => {
    const { data, error: keepError } = await keepJobRun(jobId, ranAt);

    if (!data) {
      setError(errorMessage(keepError));
    }

    return data?.path ?? null;
  }, []);

  return {
    jobs,
    keepRun,
    error,
    create: (job: JobInput) => change(() => createJob(job)),
    update: (jobId: string, job: Partial<JobInput>) => change(() => updateJob(jobId, job)),
    remove: (jobId: string) => change(() => deleteJob(jobId)),
    pause: (jobId: string) => change(() => pauseJob(jobId)),
    resume: (jobId: string) => change(() => resumeJob(jobId)),
    runNow: (jobId: string) => change(() => runJobNow(jobId)),
  };
}
