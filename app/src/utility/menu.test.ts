import { describe, expect, it } from 'vitest';
import { menuPlace } from './menu';

const viewport = { width: 400, height: 800 };

describe('menuPlace', () => {
  it('opens below the button, lined up with its right edge', () => {
    expect(
      menuPlace(
        { top: 100, bottom: 130, left: 330, right: 360, edge: 'right' },
        { width: 240, height: 240 },
        viewport,
      ),
    ).toEqual({
      top: 136,
      right: 40,
    });
  });

  it('opens above when it would run off the bottom and there is more room above', () => {
    expect(
      menuPlace(
        { top: 700, bottom: 730, left: 330, right: 360, edge: 'right' },
        { width: 240, height: 240 },
        viewport,
      ),
    ).toEqual({
      top: 454,
      right: 40,
    });
  });

  it('stays below when there is no more room above either, and never leaves the screen', () => {
    expect(
      menuPlace(
        { top: 20, bottom: 50, left: 368, right: 398, edge: 'right' },
        { width: 240, height: 900 },
        viewport,
      ),
    ).toEqual({
      top: 56,
      right: 6,
    });
  });

  it('moves right to fit when the button is near the left of the screen', () => {
    expect(
      menuPlace(
        { top: 700, bottom: 730, left: 20, right: 50, edge: 'right' },
        { width: 240, height: 100 },
        viewport,
      ),
    ).toEqual({
      top: 594,
      right: 154,
    });
  });

  it('lines up with the left of the button when asked, and moves left to fit', () => {
    const menu = { width: 240, height: 100 };

    expect(
      menuPlace({ top: 700, bottom: 730, left: 20, right: 50, edge: 'left' }, menu, viewport),
    ).toEqual({ top: 594, right: 140 });
    expect(
      menuPlace({ top: 700, bottom: 730, left: 300, right: 330, edge: 'left' }, menu, viewport),
    ).toEqual({ top: 594, right: 6 });
  });
});
