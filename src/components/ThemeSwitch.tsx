'use client';

import { useLanguage } from '@/contexts/LanguageContext';
import { setTheme, THEME_WORDS, useDark, useTheme, type Theme } from '@/lib/theme';

const ALL: Theme[] = ['system', 'light', 'dark'];

/** Device, light or dark: the same three buttons in the footer, the menu and the account. */
export function ThemeSwitch({ className = 'theme-pick' }: { className?: string }) {
  const { language } = useLanguage(), w = THEME_WORDS[language], theme = useTheme();
  return (
    <div role="group" aria-label={w.label} className={className}>
      {ALL.map((o) => <button key={o} type="button" aria-pressed={theme === o} onClick={() => setTheme(o)}>{w[o]}</button>)}
    </div>
  );
}

/** One button for the bar on a computer: it shows where it leads. */
export function ThemeButton({ className = '' }: { className?: string }) {
  const { language } = useLanguage(), w = THEME_WORDS[language], dark = useDark(), to = dark ? 'light' : 'dark';
  return (
    <button type="button" aria-label={`${w.label}: ${w[to]}`} title={w[to]} onClick={() => setTheme(to)} className={`size-11 cursor-pointer place-items-center text-ink ${className}`}>
      <svg aria-hidden viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        {dark ? <><path d="M4 18h16M7 18a5 5 0 0 1 10 0" /><path d="M12 9V5M5.6 11.6 3 9M18.4 11.6 21 9" /></> : <path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z" />}
      </svg>
    </button>
  );
}
