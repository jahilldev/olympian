import { useCallback, useEffect, useState } from 'preact/hooks';
import {
  JOBS_ACTIVE_POLL_INTERVAL_MS,
  JOBS_POLL_INTERVAL_MS,
  type Job,
  type JobInput,
  type WatchInput,
} from '../model';
import {
  createJob,
  createWatch,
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
  // A run asked for takes a few seconds to start, so the list is read often from the request
  // until the run is seen, and then for as long as anything is running.
  const [awaitingRun, setAwaitingRun] = useState(false);
  const running = (jobs ?? []).some((job) => job.running || job.starting);
  const pollInterval =
    running || awaitingRun ? JOBS_ACTIVE_POLL_INTERVAL_MS : JOBS_POLL_INTERVAL_MS;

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

    const timer = setInterval(refresh, pollInterval);

    return () => clearInterval(timer);
  }, [refresh, pollInterval]);

  useEffect(() => {
    if (running) {
      setAwaitingRun(false);
    }
  }, [running]);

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
    createWatch: (watch: WatchInput) => change(() => createWatch(watch)),
    update: (jobId: string, job: Partial<JobInput>) => change(() => updateJob(jobId, job)),
    remove: (jobId: string) => change(() => deleteJob(jobId)),
    pause: (jobId: string) => change(() => pauseJob(jobId)),
    resume: (jobId: string) => change(() => resumeJob(jobId)),
    runNow: (jobId: string) => {
      setAwaitingRun(true);

      return change(() => runJobNow(jobId));
    },
  };
}
