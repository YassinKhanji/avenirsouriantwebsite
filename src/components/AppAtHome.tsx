'use client';

import { useLanguage } from '@/contexts/LanguageContext';
import { HOME_TRANSLATIONS } from '@/lib/translations/home';

const SCREENS = ['see', 'write', 'hear'];

/** Minna's own mark, as in the app. */
const Minna = () => (
  <p dir="ltr" className="mb-5 inline-flex items-center gap-2.5 text-xl font-semibold tracking-tight text-[#1e4a4f]">
    <svg aria-hidden viewBox="4 2 92 92" className="size-11">
      <path d="M35.82 41.90C28.25 34.71 23.17 32.29 20.73 29.58A6.75 6.75 0 0 1 30.76 20.54C33.20 23.26 35.08 28.57 41.43 36.84A3.78 3.78 0 0 1 35.82 41.90ZM45.94 35.00C45.07 23.00 42.75 17.00 42.75 12.25A7.25 7.25 0 0 1 57.25 12.25C57.25 17.00 54.93 23.00 54.06 35.00A4.06 4.06 0 0 1 45.94 35.00ZM58.57 36.84C64.92 28.57 66.80 23.26 69.24 20.54A6.75 6.75 0 0 1 79.27 29.58C76.83 32.29 71.75 34.71 64.18 41.90A3.78 3.78 0 0 1 58.57 36.84Z" fill="#C4663F" /><path d="M20.73 29.59L20.73 29.58A6.75 6.75 0 0 1 30.76 20.54L30.77 20.55ZM42.75 12.80L42.75 12.25A7.25 7.25 0 0 1 57.25 12.25L57.25 12.80ZM69.23 20.55L69.24 20.54A6.75 6.75 0 0 1 79.27 29.58L79.27 29.59Z" fill="#23292B" /><circle cx="50" cy="54" r="8.6" fill="#E0AE4A" />
      <path d="M16 54C16 95 84 95 84 54" fill="none" stroke="currentColor" strokeWidth="14" strokeLinecap="round" />
    </svg>
    Minna
  </p>
);

/** Between two classes: the app that comes with every Arabic course. Its screens are photographs of the real app. */
export function AppAtHome() {
  const { language } = useLanguage();
  const t = HOME_TRANSLATIONS[language].app;
  const lang = language === 'fr' ? 'fr' : 'en'; // the two languages the app speaks
  return (
    <section id="app" className="app-home cut">
      <div className="wrap app-grid">
        <div className="phones" role="img" aria-label={t.alt}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {SCREENS.map((s) => <span key={s} className="phone"><img src={`/images/app/${s}-${lang}.webp`} alt="" width={585} height={1080} loading="lazy" decoding="async" /></span>)}
        </div>
        <div>
          <Minna />
          <h2 className="title">{t.title}</h2>
          <p className="lead mt-4">{t.body}</p>
          <dl className="mt-7 grid gap-4">
            {t.points.map((p) => <div key={p.title}><dt className="text-lg font-semibold text-ink">{p.title}</dt><dd className="leading-relaxed">{p.body}</dd></div>)}
          </dl>
          <p className="mt-7 max-w-[52ch] leading-relaxed">{t.parents}</p>
          <p className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3">
            <a href={`https://minna-web.vercel.app/${lang}/try`} target="_blank" rel="noopener noreferrer" className="btn btn-ink">{t.tryIt}</a>
            <span className="max-w-[26ch] leading-snug text-ink">{t.free}</span>
          </p>
        </div>
      </div>
    </section>
  );
}
