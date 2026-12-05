import { useCallback, useEffect, useState } from 'preact/hooks';
import { THEME_CHROME_COLOURS, THEME_STORAGE_KEY, type Theme } from '../model';
import { oppositeTheme, resolveTheme } from '../utility/theme';

const systemDark = () => matchMedia('(prefers-color-scheme: dark)');

function currentTheme(): Theme {
  return resolveTheme(localStorage.getItem(THEME_STORAGE_KEY), systemDark().matches);
}

/** The light or dark theme: follows the system until toggled, then remembers the choice. */
export function useTheme() {
  const [theme, setTheme] = useState<Theme>(currentTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', THEME_CHROME_COLOURS[theme]);
  }, [theme]);

  useEffect(() => {
    const media = systemDark();
    const followSystem = () => setTheme(currentTheme());

    media.addEventListener('change', followSystem);

    return () => media.removeEventListener('change', followSystem);
  }, []);

  const toggle = useCallback(() => {
    setTheme((current) => {
      const chosen = oppositeTheme(current);

      localStorage.setItem(THEME_STORAGE_KEY, chosen);

      return chosen;
    });
  }, []);

  return { theme, toggle };
}
