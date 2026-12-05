import type { PushState } from '../../model';

export const PUSH_COPY: Record<PushState, string> = {
  on: 'This device is told when a reply or a scheduled task finishes',
  off: 'Get told when a reply or a scheduled task finishes',
  blocked: 'Blocked for this site in the browser settings',
  unavailable: 'Not set up on the server',
  unsupported: 'Add Achilles to the home screen to use notifications',
};
