'use client';

import Footer from '@/components/Footer';
import Header from '@/components/Header';
import { type Language, useLanguage } from '@/contexts/LanguageContext';
import type { PrivacyPage } from '@/lib/translations/privacyPage';

const REACH = /(administration@avenirsouriant\.com|www\.cai\.gouv\.qc\.ca|\(?514\)? 581-5305|1325 Rue Cartier, Saint-Laurent, Quebec H4L 2N6)/;

/** The address, the phone and the Commission can be tapped where they are named. */
function Line({ text }: { text: string }) {
  return text.split(REACH).map((s, i) => {
    if (i % 2 === 0) return s;
    if (s.startsWith('1325')) return <bdi key={i} dir="ltr">{s}</bdi>;
    const href = s.includes('@') ? `mailto:${s}` : s.startsWith('www') ? `https://${s}` : 'tel:+15145815305';
    return <a key={i} href={href} dir="ltr" className="inline-block break-all font-medium text-primary underline underline-offset-4 hover:text-ink">{s}</a>;
  });
}

/** The privacy page and the terms: the same page around two texts. */
export default function LegalPage({ text, day }: { text: Record<Language, PrivacyPage>; day: string }) {
  const { language } = useLanguage();
  const t = text[language];
  const date = new Intl.DateTimeFormat({ en: 'en-CA', fr: 'fr-CA', ar: 'ar-u-nu-latn' }[language], { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(day));
  return (
    <>
      <Header />
      <main className="flex-1 bg-paper">
        <div className="wrap pb-24 pt-14 sm:pt-20">
          <h1 className="display">{t.title}</h1>
          <p className="mt-4 max-w-[44ch] text-lg text-body sm:text-xl">{t.lead}</p>
          <p className="mt-3 text-muted">{t.updated} <time dateTime={day}>{date}</time></p>
          <div className="mt-12 border-t border-line">
            {t.parts.map((p) => (
              <section key={p.h} className="grid gap-x-16 gap-y-3 border-b border-line py-8 sm:py-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
                <h2 className="text-xl font-semibold leading-snug text-ink sm:text-2xl">{p.h}</h2>
                <div className="max-w-[66ch] space-y-4 text-lg leading-relaxed">
                  {p.body.map((b, i) => (typeof b === 'string' ? <p key={i}><Line text={b} /></p> : (
                    <ul key={i} className="list-disc space-y-2.5 ps-5 marker:text-secondary">{b.map((x) => <li key={x}><Line text={x} /></li>)}</ul>
                  )))}
                </div>
              </section>
            ))}
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
