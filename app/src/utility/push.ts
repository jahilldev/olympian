import type { PushState } from '../model';

export function pushSupported(): boolean {
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}

/**
 * Which state the notifications switch shows: unsupported by this browser, unavailable because
 * the server has no keys, blocked in the browser's settings, else on or off.
 */
export function pushState(facts: {
  supported: boolean;
  publicKey: string | null;
  permission: NotificationPermission;
  subscribed: boolean;
}): PushState {
  if (!facts.supported) {
    return 'unsupported';
  }

  if (!facts.publicKey) {
    return 'unavailable';
  }

  if (facts.permission === 'denied') {
    return 'blocked';
  }

  return facts.subscribed ? 'on' : 'off';
}

/** A VAPID key arrives base64url-encoded; the browser subscribes with its bytes. */
export function keyBytes(base64Url: string): Uint8Array<ArrayBuffer> {
  const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
  const binary = atob(padded);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));

  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }

  return bytes;
}
