import { useEffect, useState } from 'preact/hooks';
import { HEALTH_POLL_INTERVAL_MS } from '../model';
import { getHealth } from '../service';

/** Whether the assistant can be reached: null until the first answer. */
export function useHealth(): boolean | null {
  const [reachable, setReachable] = useState<boolean | null>(null);

  useEffect(() => {
    let cancelled = false;

    const check = async () => {
      const { data } = await getHealth().catch(() => ({ data: undefined }));

      if (!cancelled) {
        setReachable(data?.hermes ?? false);
      }
    };

    void check();

    const timer = setInterval(check, HEALTH_POLL_INTERVAL_MS);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);

  return reachable;
}
