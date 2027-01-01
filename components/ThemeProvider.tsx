'use client';

import { createContext, useContext, useEffect, useSyncExternalStore } from 'react';
import { applyTheme, getCurrentTheme, readSavedTheme, saveTheme, THEME_STORAGE_KEY } from '../lib/siteTheme';

const ThemeContext = createContext({ isDark: true, toggleTheme: () => {} });
const changeEvent = 'blog-theme-change';

function subscribe(listener: () => void) {
  window.addEventListener(changeEvent, listener);
  return () => window.removeEventListener(changeEvent, listener);
}

function syncTheme(theme: 'light' | 'dark') {
  applyTheme(theme);
  window.dispatchEvent(new Event(changeEvent));
}

function toggleTheme() {
  const theme = getCurrentTheme() === 'dark' ? 'light' : 'dark';
  syncTheme(theme);
  saveTheme(theme);
}

const getIsDark = () => getCurrentTheme() === 'dark';
const getServerIsDark = () => true;

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const isDark = useSyncExternalStore(subscribe, getIsDark, getServerIsDark);

  useEffect(() => {
    function restore() {
      syncTheme(readSavedTheme() ?? getCurrentTheme());
    }

    function syncStorage(event: StorageEvent) {
      if (event.key === THEME_STORAGE_KEY && (event.newValue === 'light' || event.newValue === 'dark')) {
        syncTheme(event.newValue);
      }
    }

    restore();
    window.addEventListener('pageshow', restore);
    window.addEventListener('storage', syncStorage);
    return () => {
      window.removeEventListener('pageshow', restore);
      window.removeEventListener('storage', syncStorage);
    };
  }, []);

  return <ThemeContext.Provider value={{ isDark, toggleTheme }}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);
