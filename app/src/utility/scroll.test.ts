import { describe, expect, it } from 'vitest';
import { followsEnd } from './scroll';

describe('followsEnd', () => {
  it('lets go on any move up, even inside the band near the end', () => {
    expect(followsEnd({ top: 990, previousTop: 1000, distanceToEnd: 10 }, true)).toBe(false);
  });

  it('keeps what was decided when the position was clamped to the end of shrunk content', () => {
    expect(followsEnd({ top: 900, previousTop: 1000, distanceToEnd: 0 }, true)).toBe(true);
    expect(followsEnd({ top: 7, previousTop: 252, distanceToEnd: 0 }, false)).toBe(false);
  });

  it('takes hold again when the reader scrolls back down near the end', () => {
    expect(followsEnd({ top: 960, previousTop: 900, distanceToEnd: 40 }, false)).toBe(true);
  });

  it('stays let go for a move down that stops short of the end', () => {
    expect(followsEnd({ top: 700, previousTop: 600, distanceToEnd: 300 }, false)).toBe(false);
  });

  it('keeps following when the content grew below a reader who did not move', () => {
    expect(followsEnd({ top: 1000, previousTop: 1000, distanceToEnd: 200 }, true)).toBe(true);
  });
});
