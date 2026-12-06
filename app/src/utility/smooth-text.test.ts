import { describe, expect, it } from 'vitest';
import { nextShownLength } from './smooth-text';

describe('nextShownLength', () => {
  it('reveals a share of what has arrived, and always something', () => {
    expect(nextShownLength('', 'a'.repeat(100))).toBe(18);
    expect(nextShownLength('aaa', 'aaab')).toBe(4);
  });

  it('stays put when everything is shown', () => {
    expect(nextShownLength('done', 'done')).toBe(4);
  });

  it('shows a text that was replaced whole', () => {
    expect(nextShownLength('Rain unt', 'The answer is 42.')).toBe(17);
  });
});
