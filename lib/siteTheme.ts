export const THEME_STORAGE_KEY = 'blog-theme';
const fallbackKey = 'blog-theme-session';

type SiteTheme = 'light' | 'dark';
const themeColors: Record<SiteTheme, string> = { dark: '#101826', light: '#f7fafd' };

function readTheme(storageName: 'sessionStorage' | 'localStorage', key: string): SiteTheme | null {
  try {
    const value = window[storageName].getItem(key);
    return value === 'light' || value === 'dark' ? value : null;
  } catch {
    return null;
  }
}

export function readSavedTheme() {
  return readTheme('sessionStorage', fallbackKey) ?? readTheme('localStorage', THEME_STORAGE_KEY);
}

export function saveTheme(theme: SiteTheme) {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    try { window.sessionStorage.setItem(fallbackKey, theme); } catch { /* The live document retains the theme. */ }
    return;
  }
  try { window.sessionStorage.removeItem(fallbackKey); } catch { /* Session storage may be disabled. */ }
}

export function getCurrentTheme(): SiteTheme {
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
}

export function applyTheme(theme: SiteTheme) {
  const root = document.documentElement;
  root.classList.toggle('dark', theme === 'dark');
  root.dataset.theme = theme;
  root.style.colorScheme = 'only ' + theme;

  for (const [name, content] of [['theme-color', themeColors[theme]], ['color-scheme', 'only ' + theme]]) {
    let meta = document.head.querySelector<HTMLMetaElement>('meta[name="' + name + '"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = name;
      document.head.append(meta);
    }
    meta.content = content;
  }
}

export const themeInitScript = `
(function () {
  function read(storage, key) {
    try {
      var value = window[storage].getItem(key);
      return value === 'light' || value === 'dark' ? value : null;
    } catch (_) {
      return null;
    }
  }
  var theme = read('sessionStorage', ${JSON.stringify(fallbackKey)}) ||
    read('localStorage', ${JSON.stringify(THEME_STORAGE_KEY)}) || 'dark';
  var root = document.documentElement;
  root.classList.toggle('dark', theme === 'dark');
  root.dataset.theme = theme;
  root.style.colorScheme = 'only ' + theme;
})();
`;
