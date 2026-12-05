import { useEffect, useState } from 'preact/hooks';
import type { JobRun } from '../model';
import { listJobRuns } from '../service';

/** A job's recent runs, reloaded whenever the job runs again. */
export function useJobRuns(jobId: string | null, lastRunAt: string | null) {
  const [runs, setRuns] = useState<JobRun[] | null>(null);

  useEffect(() => {
    if (!jobId) {
      setRuns(null);

      return;
    }

    let cancelled = false;

    void listJobRuns(jobId).then(({ data }) => {
      if (!cancelled) {
        setRuns(data ?? []);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [jobId, lastRunAt]);

  return runs;
}
