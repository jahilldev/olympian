import { useEffect, useState } from 'preact/hooks';
import { LOAD_HISTORY_SAMPLES, LOAD_POLL_INTERVAL_MS, type Load } from '../model';
import { getLoad } from '../service';

/**
 * The machine's load every couple of seconds for as long as the page using this is open and in
 * view, oldest first. Nothing is kept on the server: the history starts when the page opens.
 */
export function useLoadHistory(): Load[] {
  const [history, setHistory] = useState<Load[]>([]);

  useEffect(() => {
    let cancelled = false;

    const read = async () => {
      if (document.visibilityState !== 'visible') {
        return;
      }

      const { data } = await getLoad().catch(() => ({ data: undefined }));

      if (!cancelled && data) {
        setHistory((current) => [...current, data].slice(-LOAD_HISTORY_SAMPLES));
      }
    };

    void read();

    const timer = setInterval(() => void read(), LOAD_POLL_INTERVAL_MS);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);

  return history;
}
