'use client';

import Link from 'next/link';
import { useLanguage } from '@/contexts/LanguageContext';
import { HOME_TRANSLATIONS } from '@/lib/translations/home';

/** The last word of a page: register, or call first. */
export function Closing() {
  const { language } = useLanguage();
  const t = HOME_TRANSLATIONS[language].closing;
  return (
    <section className="bg-pine text-white">
      <div className="wrap grid items-end gap-x-16 gap-y-8 py-16 sm:py-20 lg:grid-cols-[1.2fr_0.8fr]">
        <div>
          <h2 className="title !text-white">{t.title}</h2>
          <p className="mt-3 max-w-[54ch] text-lg leading-relaxed text-white/90">{t.body}</p>
        </div>
        <div className="lg:text-end">
          <Link href="/register-now/" className="btn btn-sun">{t.register}</Link>
          <p className="mt-5 text-white/90">{t.or} <a href="tel:+15145815305" dir="ltr" className="whitespace-nowrap font-medium text-white underline underline-offset-4">(514) 581-5305</a></p>
        </div>
      </div>
    </section>
  );
}
