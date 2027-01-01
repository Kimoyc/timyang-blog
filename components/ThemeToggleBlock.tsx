'use client';

import { Moon, Sun } from 'lucide-react';
import { useTheme } from './ThemeProvider';

export default function ThemeToggleBlock() {
  const { isDark, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label="夜间模式"
      aria-pressed={isDark}
      className="inline-flex min-h-11 shrink-0 touch-manipulation cursor-pointer items-center gap-2 rounded-full border border-white/60 bg-white/60 px-3 text-sm font-semibold text-slate-800 shadow-sm backdrop-blur-md hover:bg-white dark:border-white/15 dark:bg-slate-900/75 dark:text-white dark:hover:bg-slate-800"
    >
      {isDark ? <Moon size={18} aria-hidden="true" /> : <Sun size={18} aria-hidden="true" />}
      <span aria-hidden="true" className="hidden sm:inline">{isDark ? '夜间模式' : '日间模式'}</span>
    </button>
  );
}
