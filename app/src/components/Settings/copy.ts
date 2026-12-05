import type { PushState } from '../../model';

export const PUSH_COPY: Record<PushState, string> = {
  on: 'This device is told when a reply or a scheduled task finishes',
  off: 'Get told when a reply or a scheduled task finishes',
  blocked: 'Blocked for this site in the browser settings',
  unavailable: 'Not set up on the server',
  unsupported: 'Add Achilles to the home screen to use notifications',
};

/** What the location switch says of itself: why it is off when it cannot be on, else what it does. */
export function locationCopy(location: { supported: boolean; sharing: boolean; refused: boolean }) {
  if (!location.supported) {
    return 'This browser cannot say where it is';
  }

  if (location.refused) {
    return 'The browser refused: allow location for this site, then try again';
  }

  return location.sharing
    ? 'Each message says roughly where this device is'
    : 'Off: Achilles does not know where you are';
}
