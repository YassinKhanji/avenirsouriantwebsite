'use client';

import Link from 'next/link';
import { LivingLogo } from '@/components/LivingLogo';
import { useLanguage } from '@/contexts/LanguageContext';
import { HOME_TRANSLATIONS } from '@/lib/translations/home';

/** The last word of a page: register, or call first. */
export function Closing() {
  const { language } = useLanguage();
  const t = HOME_TRANSLATIONS[language].closing;
  return (
    <section className="closing">
      <div className="wrap closing-grid">
        <LivingLogo className="closing-logo" />
        <div>
          <h2 className="title">{t.title}</h2>
          <p className="lead mt-3">{t.body}</p>
          <p className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3 text-ink">
            <Link href="/family/register/" className="btn btn-ink">{t.register}</Link>
            <span>{t.or} <a href="tel:+15145815305" dir="ltr" className="whitespace-nowrap font-semibold underline underline-offset-4">(514) 581-5305</a></span>
          </p>
        </div>
      </div>
    </section>
  );
}
