import { describe, expect, it } from 'vitest';
import { oppositeTheme, resolveTheme } from './theme';

describe('resolveTheme', () => {
  it('keeps the theme chosen on this device, whatever the system says', () => {
    expect(resolveTheme('light', true)).toBe('light');
    expect(resolveTheme('dark', false)).toBe('dark');
  });

  it('follows the system until a choice is made, or when the stored value is not a theme', () => {
    expect(resolveTheme(null, true)).toBe('dark');
    expect(resolveTheme(null, false)).toBe('light');
    expect(resolveTheme('sepia', false)).toBe('light');
  });
});

describe('oppositeTheme', () => {
  it('flips the theme', () => {
    expect(oppositeTheme('dark')).toBe('light');
    expect(oppositeTheme('light')).toBe('dark');
  });
});
