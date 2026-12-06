import { SMOOTH_TEXT_CATCH_UP } from '../model';

/**
 * How much of a growing text to show on the next frame: a share of what is not shown yet, and
 * at least one character, so it flows at the speed it arrives. Text that was replaced, not
 * added to, is shown whole.
 */
export function nextShownLength(shownText: string, arrivedText: string): number {
  if (!arrivedText.startsWith(shownText)) {
    return arrivedText.length;
  }

  const unshownLength = arrivedText.length - shownText.length;

  return shownText.length + Math.ceil(unshownLength * SMOOTH_TEXT_CATCH_UP);
}
