import { STICK_TO_BOTTOM_PX } from '../model';

export interface ScrollPosition {
  /** The scroller's `scrollTop` now. */
  top: number;
  /** Its `scrollTop` at the last scroll event, or after the last move to the end. */
  previousTop: number;
  /** How far the end of the content is below the bottom of the view. */
  distanceToEnd: number;
}

/**
 * Whether a chat should go on following its end after a scroll. Any move up lets go, however
 * small: a reply that is still arriving resizes the chat many times a second, and a touch drag or
 * the first frames of a smooth wheel scroll would otherwise be pulled back before they left the
 * band near the end. A move up that ends at the very end is the browser clamping the position to
 * content that shrank, not the reader, and keeps what was decided. Moving down into the band near
 * the end takes hold again; any other move keeps what was decided.
 */
export function followsEnd(position: ScrollPosition, following: boolean): boolean {
  if (position.top < position.previousTop - 1) {
    return position.distanceToEnd <= 1 ? following : false;
  }

  return following || position.distanceToEnd < STICK_TO_BOTTOM_PX;
}
