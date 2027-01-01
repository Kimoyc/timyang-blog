"use client";
import { useTheme } from './ThemeProvider';
import Fireflies from './Fireflies';
import Sakura from './Sakura';

export default function BackgroundEffects() {
  const { isDark } = useTheme();

  return isDark ? <Fireflies /> : <Sakura />;
}
