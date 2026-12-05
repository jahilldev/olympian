import { describe, expect, it } from 'vitest';
import { shortAge } from './time';

describe('shortAge', () => {
  const now = new Date('2026-12-05T12:00:00Z').getTime();

  it('counts in the largest unit that fits', () => {
    expect(shortAge('2026-12-05T11:59:40Z', now)).toBe('now');
    expect(shortAge('2026-12-05T11:15:00Z', now)).toBe('45m');
    expect(shortAge('2026-12-05T07:00:00Z', now)).toBe('5h');
    expect(shortAge('2026-12-02T12:00:00Z', now)).toBe('3d');
  });

  it('is empty when there is no time', () => {
    expect(shortAge(null, now)).toBe('');
  });
});
