import type { ApprovalChoice } from '../model';

/**
 * What Hermes is told when a permission is answered. Approving covers this one request, or every
 * request like it for the rest of the chat when that was ticked and Hermes offers it. "Always"
 * is never sent: a permission that outlives the chat is given in the settings, where it can be
 * seen and taken back.
 */
export function approvalChoice(
  approved: boolean,
  forChat: boolean,
  offeredChoices: ApprovalChoice[],
): ApprovalChoice {
  if (!approved) {
    return 'deny';
  }

  return forChat && offeredChoices.includes('session') ? 'session' : 'once';
}
