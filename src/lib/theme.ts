'use client';

import { useSyncExternalStore } from 'react';
import { DARK, THEME_KEY as KEY } from './themeFirst';

/** What the visitor chose. "system" follows the device, and is what everyone starts with. */
export type Theme = 'system' | 'light' | 'dark';

const read = (): Theme => { try { const v = localStorage.getItem(KEY); return v === 'light' || v === 'dark' ? v : 'system'; } catch { return 'system'; } };
export const isDark = () => document.documentElement.dataset.theme === 'dark';

function apply() {
  const chosen = read(), dark = chosen === 'dark' || (chosen === 'system' && matchMedia(DARK).matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  // the browser's own bar: both of the page's colours give way to the one in use
  const bars = [...document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')];
  bars.forEach((m) => { m.dataset.own ??= m.content; });
  const now = bars.find((m) => m.media.includes(dark ? 'dark' : 'light'));
  if (now) bars.forEach((m) => { m.content = chosen === 'system' ? m.dataset.own! : now.dataset.own!; });
  dispatchEvent(new Event('themechange'));
}

export function setTheme(theme: Theme) {
  try { if (theme === 'system') localStorage.removeItem(KEY); else localStorage.setItem(KEY, theme); } catch { /* a private window: the choice lasts for this page only */ }
  if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.documentElement.dataset.changing = '';
    void document.startViewTransition(apply).finished.finally(() => { delete document.documentElement.dataset.changing; });
  } else apply();
}

function listen(change: () => void) {
  const other = (e: StorageEvent) => { if (e.key === KEY) apply(); }; // chosen in another tab
  addEventListener('themechange', change); addEventListener('storage', other);
  return () => { removeEventListener('themechange', change); removeEventListener('storage', other); };
}
export const useTheme = () => useSyncExternalStore(listen, read, () => 'system' as Theme);
export const useDark = () => useSyncExternalStore(listen, isDark, () => false);

export const THEME_WORDS = {
  en: { label: 'Appearance', system: 'Device', light: 'Light', dark: 'Dark' },
  fr: { label: 'Apparence', system: 'Appareil', light: 'Clair', dark: 'Sombre' },
  ar: { label: 'المظهر', system: 'حسب الجهاز', light: 'فاتح', dark: 'داكن' },
} as const;
