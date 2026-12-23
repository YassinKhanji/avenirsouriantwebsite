'use client';

import Image from 'next/image';
import { Closing } from '@/components/Closing';
import Footer from '@/components/Footer';
import Header from '@/components/Header';
import { LessonWord } from '@/components/LessonWord';
import { ProgramList } from '@/components/ProgramList';
import { useLanguage } from '@/contexts/LanguageContext';
import { HOME_TRANSLATIONS } from '@/lib/translations/home';

const PHONE = <a href="tel:+15145815305" dir="ltr" className="font-medium text-primary underline underline-offset-4 hover:text-ink">(514) 581-5305</a>;
const MAP = 'https://maps.google.com/?q=1325+Rue+Cartier,+Saint-Laurent,+QC+H4L+2N6';
/** One letter, its vowels, a word, a sentence: what the four steps of the reading method show. */
const STEPS = ['ب', 'بَ بِ بُ', 'باب', 'اَلْبابُ كَبيرٌ'];

export default function Home() {
  const { language } = useLanguage();
  const t = HOME_TRANSLATIONS[language];
  return (
    <>
      <Header />
      <main className="flex-1 overflow-x-clip">
        <section className="wrap grid items-center gap-x-16 gap-y-10 pb-16 pt-10 sm:pt-14 lg:min-h-[calc(100svh-5.5rem)] lg:grid-cols-[minmax(0,1fr)_minmax(0,0.92fr)] lg:py-14">
          <div>
            <h1 className="display text-balance">{t.hero.title}</h1>
            <p className="mt-6 max-w-[50ch] text-[1.125rem] leading-[1.75] text-body sm:text-xl sm:leading-[1.7]">{t.hero.body}</p>
            <p className="mt-9 flex flex-wrap items-center gap-x-5 gap-y-4 text-lg text-body">
              <a href="#programs" className="btn btn-green">{t.hero.find}</a>
              <span>{t.hero.call} {PHONE}</span>
            </p>
          </div>
          <figure className="mx-auto w-full max-w-[34rem] text-primary">
            <LessonWord label={t.hero.wordLabel} />
            <figcaption className="mx-auto mt-2 max-w-[52ch] text-balance text-[0.95rem] leading-relaxed text-muted">{t.hero.caption}</figcaption>
          </figure>
        </section>

        <section id="programs" className="scroll-mt-20 bg-tint py-20 sm:py-24">
          <div className="wrap">
            <h2 className="title">{t.programs.title}</h2>
            <p className="mt-3 text-lg text-body">{t.programs.body}</p>
            <ProgramList />
          </div>
        </section>

        <section className="wrap py-20 sm:py-28">
          <h2 className="title">{t.method.title}</h2>
          <p className="mt-3 max-w-[60ch] text-lg leading-relaxed text-body">{t.method.body}</p>
          <ol className="mt-12 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-[0.8fr_1.1fr_0.9fr_1.3fr]">
            {t.method.steps.map((s, i) => (
              <li key={s.title}>
                <p lang="ar" dir="rtl" className="lesson-sheet font-arabic">{STEPS[i]}</p>
                <h3 className="mt-5 font-heading text-[1.6rem] font-semibold leading-tight text-ink">{s.title}</h3>
                <p className="mt-1 leading-relaxed text-body">{s.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="centre" className="scroll-mt-20 border-t border-line">
          <div className="grid lg:grid-cols-2">
            <div className="relative aspect-[4/3] lg:aspect-auto lg:min-h-[38rem]">
              <Image src="/images/classroom_hero.jpg" alt={t.centre.photo} fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
            </div>
            <div className="flex flex-col justify-center px-5 py-14 sm:px-10 lg:max-w-[38rem] lg:px-16">
              <h2 className="title">{t.centre.title}</h2>
              <p className="mt-4 text-lg leading-relaxed text-body">{t.centre.body}</p>
              <address className="mt-7 not-italic leading-relaxed text-ink">
                <span dir="ltr" className="inline-block text-start">1325 Rue Cartier<br />Saint-Laurent, QC H4L 2N6</span><br />
                <a href={MAP} target="_blank" rel="noopener noreferrer" className="font-medium text-primary underline underline-offset-4 hover:text-ink">{t.centre.map}</a>
              </address>
              <dl className="mt-10 grid grid-cols-2 gap-x-8 gap-y-6 border-t border-line pt-8 sm:grid-cols-4">
                {t.centre.stats.map((s) => (
                  <div key={s.label} className="flex flex-col-reverse justify-end">
                    <dt className="leading-snug text-body">{s.label}</dt>
                    <dd className="font-heading text-[2.4rem] font-semibold leading-none text-primary">{s.val}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>

        <section className="bg-tint py-20 sm:py-24">
          <div className="wrap">
            <h2 className="title">{t.parents.title}</h2>
            <div className="mt-10 grid gap-x-12 gap-y-10 lg:grid-cols-3">
              {t.parents.items.map((p) => (
                <figure key={p.name} className="flex flex-col">
                  <blockquote className="font-heading text-[1.55rem] leading-[1.35] text-ink">{p.quote}</blockquote>
                  <figcaption className="mt-4 text-body">{p.name}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        <section className="wrap grid gap-x-16 gap-y-10 py-20 sm:py-28 lg:grid-cols-[0.8fr_1.2fr]">
          <h2 className="title">{t.questions.title}</h2>
          <div className="border-b border-line">
            {t.questions.items.map((x) => (
              <details key={x.q} className="faq border-t border-line">
                <summary className="flex cursor-pointer items-center justify-between gap-6 py-5 font-heading text-[1.5rem] font-medium leading-snug text-ink">{x.q}<span aria-hidden className="faq-mark" /></summary>
                <p className="max-w-[60ch] pb-6 leading-[1.75] text-body">{x.a}</p>
              </details>
            ))}
          </div>
        </section>

        <Closing />
      </main>
      <Footer />
    </>
  );
}
