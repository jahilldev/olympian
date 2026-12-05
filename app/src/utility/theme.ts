import type { Theme } from '../model';

/** The theme to show: the one chosen on this device, else whatever the system is set to. */
export function resolveTheme(storedTheme: string | null, systemPrefersDark: boolean): Theme {
  if (storedTheme === 'light' || storedTheme === 'dark') {
    return storedTheme;
  }

  return systemPrefersDark ? 'dark' : 'light';
}

export function oppositeTheme(theme: Theme): Theme {
  return theme === 'dark' ? 'light' : 'dark';
}
