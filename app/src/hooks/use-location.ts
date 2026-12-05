import { useCallback, useState } from 'preact/hooks';
import {
  LOCATION_MAX_AGE_MS,
  LOCATION_STORAGE_KEY,
  LOCATION_TIMEOUT_MS,
  type Location,
} from '../model';

function position(): Promise<Location | null> {
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve({ latitude: coords.latitude, longitude: coords.longitude }),
      () => resolve(null),
      { maximumAge: LOCATION_MAX_AGE_MS, timeout: LOCATION_TIMEOUT_MS },
    );
  });
}

/**
 * Whether this device shares where it is with each message. The choice is kept on the device;
 * turning it on asks the browser for permission, and it stays off when that is refused.
 */
export function useLocation() {
  const supported = 'geolocation' in navigator;
  const [sharing, setSharing] = useState(
    () => supported && localStorage.getItem(LOCATION_STORAGE_KEY) === 'on',
  );
  const [refused, setRefused] = useState(false);

  const toggle = useCallback(async () => {
    if (sharing) {
      localStorage.removeItem(LOCATION_STORAGE_KEY);
      setSharing(false);

      return;
    }

    const allowed = (await position()) !== null;

    setRefused(!allowed);

    if (allowed) {
      localStorage.setItem(LOCATION_STORAGE_KEY, 'on');
      setSharing(true);
    }
  }, [sharing]);

  /** Where the phone is now, or null when it is not shared or cannot be found in time. */
  const locate = useCallback(() => (sharing ? position() : Promise.resolve(null)), [sharing]);

  return { supported, sharing, refused, toggle, locate };
}
