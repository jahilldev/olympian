import { useEffect, useState } from 'preact/hooks';
import type { ActivityEntry } from '../model';
import { errorMessage, getActivity } from '../service';

/** What was done outside the sandbox, newest first; null while it is being read. */
export function useActivity() {
  const [entries, setEntries] = useState<ActivityEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void getActivity().then(({ data, error: failure }) => {
      setEntries(data?.entries ?? []);
      setError(data ? null : errorMessage(failure));
    });
  }, []);

  return { entries, error };
}
