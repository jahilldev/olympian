import { MENU_GAP, type MenuAnchor, type MenuPlace } from '../model';

/**
 * Where a menu opens beside the button that opened it: below, its right edge on the button's,
 * unless it would run off the bottom of the screen and there is more room above.
 */
export function menuPlace(
  anchor: MenuAnchor,
  menuHeight: number,
  viewport: { width: number; height: number },
): MenuPlace {
  const right = Math.max(MENU_GAP, viewport.width - anchor.right);
  const roomBelow = viewport.height - anchor.bottom;
  const fitsBelow = roomBelow >= menuHeight + MENU_GAP * 2;

  if (fitsBelow || roomBelow >= anchor.top) {
    return { top: anchor.bottom + MENU_GAP, right };
  }

  return { top: Math.max(MENU_GAP, anchor.top - menuHeight - MENU_GAP), right };
}
