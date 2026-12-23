'use client';

import { useLanguage, type Language } from '@/contexts/LanguageContext';

const LANGUAGES: { code: Language; short: string; name: string }[] = [
  { code: 'fr', short: 'FR', name: 'Français' },
  { code: 'en', short: 'EN', name: 'English' },
  { code: 'ar', short: 'ع', name: 'العربية' },
];

/** The three languages side by side: one tap instead of a menu, and no flags, since a language is not a country. */
export function LanguageSwitcher({ className = '' }: { className?: string }) {
  const { language, setLanguage } = useLanguage();
  return (
    <div role="group" aria-label="Langue / Language / اللغة" dir="ltr" className={`flex ${className}`}>
      {LANGUAGES.map((l) => (
        <button key={l.code} type="button" lang={l.code} aria-label={`${l.short}, ${l.name}`} aria-pressed={language === l.code} onClick={() => setLanguage(l.code)}
          className="grid h-11 min-w-10 cursor-pointer place-items-center text-muted underline-offset-8 hover:text-ink aria-pressed:font-medium aria-pressed:text-primary aria-pressed:underline aria-pressed:decoration-2">
          {l.short}
        </button>
      ))}
    </div>
  );
}
