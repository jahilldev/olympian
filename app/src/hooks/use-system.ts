import { useEffect, useState } from 'preact/hooks';
import { SYSTEM_POLL_INTERVAL_MS, type System } from '../model';
import { getSystem } from '../service';

/** How the machine and the services behind the assistant are doing; null until the first answer. */
export function useSystem(): System | null {
  const [system, setSystem] = useState<System | null>(null);

  useEffect(() => {
    let cancelled = false;

    const read = async () => {
      const { data } = await getSystem().catch(() => ({ data: undefined }));

      if (!cancelled && data) {
        setSystem(data);
      }
    };

    void read();

    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        void read();
      }
    }, SYSTEM_POLL_INTERVAL_MS);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);

  return system;
}
