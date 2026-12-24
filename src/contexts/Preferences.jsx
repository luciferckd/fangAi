import { useLayoutEffect, useState } from 'react';
import { PreferencesContext } from '../hooks/usePreferences';

function useSavedOption(name, fallback) {
  const [value, setValue] = useState(
    () => localStorage.getItem(name) ?? fallback,
  );
  return [
    value,
    (next) => {
      localStorage.setItem(name, next);
      setValue(next);
    },
  ];
}

export default function Preferences({ children }) {
  const [theme, setTheme] = useSavedOption('fang_theme', 'light');
  const [enter, setEnter] = useSavedOption('fang_enter_to_send', 'on');
  const [shortcuts, setShortcuts] = useSavedOption(
    'fang_prompt_shortcuts',
    'on',
  );
  const [systemDark, setSystemDark] = useState(
    () => window.matchMedia('(prefers-color-scheme: dark)').matches,
  );
  const dark = theme === 'system' ? systemDark : theme === 'dark';

  useLayoutEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const sync = () => setSystemDark(media.matches);
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  }, [dark]);

  return (
    <PreferencesContext.Provider
      value={{
        theme,
        setTheme,
        dark,
        enterToSend: enter === 'on',
        toggleEnter: () => setEnter(enter === 'on' ? 'off' : 'on'),
        showShortcuts: shortcuts === 'on',
        toggleShortcuts: () => setShortcuts(shortcuts === 'on' ? 'off' : 'on'),
      }}
    >
      {children}
    </PreferencesContext.Provider>
  );
}
