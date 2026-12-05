import { useCallback, useEffect, useState } from 'preact/hooks';
import type { PushState } from '../model';
import { getPushKey, removePushSubscription, savePushSubscription } from '../service';
import { keyBytes, pushState, pushSupported } from '../utility/push';

/** This device's notifications: whether they can be used, are on, and turning them on or off. */
export function usePush() {
  const [state, setState] = useState<PushState | null>(null);
  const [publicKey, setPublicKey] = useState<string | null>(null);

  const refresh = useCallback(async (key: string | null) => {
    const supported = pushSupported();
    const registration = supported ? await navigator.serviceWorker.ready : null;
    const subscription = await registration?.pushManager.getSubscription();

    setState(
      pushState({
        supported,
        publicKey: key,
        permission: supported ? Notification.permission : 'default',
        subscribed: Boolean(subscription),
      }),
    );
  }, []);

  useEffect(() => {
    void getPushKey().then(({ data }) => {
      setPublicKey(data?.publicKey ?? null);
      void refresh(data?.publicKey ?? null);
    });
  }, [refresh]);

  const enable = useCallback(async () => {
    if (!publicKey || (await Notification.requestPermission()) !== 'granted') {
      await refresh(publicKey);

      return;
    }

    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: keyBytes(publicKey),
    });

    await savePushSubscription(subscription.toJSON());
    await refresh(publicKey);
  }, [publicKey, refresh]);

  const disable = useCallback(async () => {
    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.getSubscription();

    if (subscription) {
      await removePushSubscription(subscription.endpoint);
      await subscription.unsubscribe();
    }

    await refresh(publicKey);
  }, [publicKey, refresh]);

  return { state, enable, disable };
}
