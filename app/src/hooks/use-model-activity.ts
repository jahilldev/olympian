import { useEffect, useState } from 'preact/hooks';
import { LOAD_POLL_INTERVAL_MS, type Load } from '../model';
import { getLoad } from '../service';

/**
 * What the model is doing now, asked every couple of seconds while `watching`: a reply that has
 * gone quiet is usually the model thinking, which Hermes does not pass on as it happens.
 */
export function useModelActivity(watching: boolean): Load['speed'] | undefined {
  const [speed, setSpeed] = useState<Load['speed']>();

  useEffect(() => {
    setSpeed(undefined);

    if (!watching) {
      return;
    }

    let cancelled = false;

    const read = async () => {
      const { data } = await getLoad().catch(() => ({ data: undefined }));

      if (!cancelled && data) {
        setSpeed(data.speed);
      }
    };

    void read();

    const timer = setInterval(() => void read(), LOAD_POLL_INTERVAL_MS);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [watching]);

  return speed;
}
