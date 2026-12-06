import { describe, expect, it } from 'vitest';
import { menuPlace } from './menu';

const viewport = { width: 400, height: 800 };

describe('menuPlace', () => {
  it('opens below the button, lined up with its right edge', () => {
    expect(menuPlace({ top: 100, bottom: 130, right: 360 }, 240, viewport)).toEqual({
      top: 136,
      right: 40,
    });
  });

  it('opens above when it would run off the bottom and there is more room above', () => {
    expect(menuPlace({ top: 700, bottom: 730, right: 360 }, 240, viewport)).toEqual({
      top: 454,
      right: 40,
    });
  });

  it('stays below when there is no more room above either, and never leaves the screen', () => {
    expect(menuPlace({ top: 20, bottom: 50, right: 398 }, 900, viewport)).toEqual({
      top: 56,
      right: 6,
    });
  });
});
