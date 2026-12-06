import { MENU_GAP, type MenuAnchor, type MenuPlace, type MenuSize } from '../model';

/**
 * Where a menu opens beside the button that opened it: below, one edge lined up with the
 * button's, unless it would run off the bottom of the screen and there is more room above. It
 * is moved sideways to fit when that would put it off either side of the screen.
 */
export function menuPlace(
  anchor: MenuAnchor,
  menu: MenuSize,
  viewport: { width: number; height: number },
): MenuPlace {
  const rightAtButton =
    anchor.edge === 'right'
      ? viewport.width - anchor.right
      : viewport.width - anchor.left - menu.width;
  const rightAtScreenLeft = viewport.width - menu.width - MENU_GAP;
  const right = Math.max(MENU_GAP, Math.min(rightAtButton, rightAtScreenLeft));
  const roomBelow = viewport.height - anchor.bottom;
  const fitsBelow = roomBelow >= menu.height + MENU_GAP * 2;

  if (fitsBelow || roomBelow >= anchor.top) {
    return { top: anchor.bottom + MENU_GAP, right };
  }

  return { top: Math.max(MENU_GAP, anchor.top - menu.height - MENU_GAP), right };
}
