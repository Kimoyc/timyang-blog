"use client";
import { createContext, useContext, useEffect, useState, useCallback } from 'react';

const ThemeContext = createContext({ isDark: true, toggleTheme: () => {} });

const STORAGE_KEY = 'blog-theme';
const THEME_COLOR_DARK = '#101826';
const THEME_COLOR_LIGHT = '#f7fafd';

function applyTheme(dark: boolean) {
  const root = document.documentElement;
  root.classList.toggle('dark', dark);
  root.dataset.theme = dark ? 'dark' : 'light';
  root.style.colorScheme = dark ? 'dark' : 'light';

  // 同步 PWA 状态栏/标题栏主题色
  const themeColor = dark ? THEME_COLOR_DARK : THEME_COLOR_LIGHT;
  let metaTheme = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (!metaTheme) {
    metaTheme = document.createElement('meta');
    metaTheme.name = 'theme-color';
    document.head.appendChild(metaTheme);
  }
  metaTheme.content = themeColor;

  // 同步 color-scheme meta，防止 Android Chrome / Edge 自动深色模式强行反色
  let metaScheme = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
  if (!metaScheme) {
    metaScheme = document.createElement('meta');
    metaScheme.name = 'color-scheme';
    document.head.appendChild(metaScheme);
  }
  metaScheme.content = dark ? 'dark' : 'light';
}

function readSavedTheme(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) !== 'light';
  } catch {
    return true;
  }
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  // 默认设为 true，这样在读取到配置前，如果是夜间模式就不会闪烁
  const [isDark, setIsDark] = useState(true);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const isDarkMode = readSavedTheme();
    setIsDark(isDarkMode);
    applyTheme(isDarkMode);
    setMounted(true);

    // 兼容 PWA 从后台恢复 / bfcache 或多标签页切换
    const handleSync = () => {
      const latest = readSavedTheme();
      setIsDark(latest);
      applyTheme(latest);
    };
    window.addEventListener('pageshow', handleSync);
    window.addEventListener('storage', handleSync);
    return () => {
      window.removeEventListener('pageshow', handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, []);

  // 监听 isDark 状态变化，确保路由切换后 html class / color-scheme / theme-color 保持一致
  useEffect(() => {
    if (!mounted) return;
    applyTheme(isDark);
  }, [isDark, mounted]);

  const toggleTheme = useCallback(() => {
    setIsDark((prev) => {
      const newDark = !prev;
      applyTheme(newDark);
      try {
        localStorage.setItem(STORAGE_KEY, newDark ? 'dark' : 'light');
      } catch {
        // 某些 PWA/隐私模式禁用存储时仍保持当次会话可切换
      }
      return newDark;
    });
  }, []);

  // 在客户端挂载完成前，为了防止闪屏，先隐藏内容
  if (!mounted) {
    return <div className="invisible">{children}</div>;
  }

  return (
    <ThemeContext.Provider value={{ isDark, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);
