import { useCallback, useState } from 'react';

const KEY = 'stageflow-theme';

function currentTheme() {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

/** Light/dark theme stored in localStorage; the initial value is applied by index.html before React loads. */
export function useTheme() {
  const [theme, setTheme] = useState(currentTheme);
  const toggle = useCallback(() => {
    const next = currentTheme() === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem(KEY, next);
    } catch {
      // Storage unavailable (private mode): the choice lasts for this page only.
    }
    setTheme(next);
  }, []);
  return [theme, toggle];
}
