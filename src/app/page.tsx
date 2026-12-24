'use client';

import Image from 'next/image';
import Link from 'next/link';
import { AppAtHome } from '@/components/AppAtHome';
import { CourseCards } from '@/components/CourseCards';
import Footer from '@/components/Footer';
import Header from '@/components/Header';
import { LetterStory } from '@/components/LetterStory';
import { useLanguage } from '@/contexts/LanguageContext';
import { HOME_TRANSLATIONS } from '@/lib/translations/home';
import { World } from '@/world/World';

const PHONE = <a href="tel:+15145815305" dir="ltr" className="whitespace-nowrap font-semibold underline underline-offset-4">(514) 581-5305</a>;
const MAP = 'https://maps.google.com/?q=1325+Rue+Cartier,+Saint-Laurent,+QC+H4L+2N6';

export default function Home() {
  const { language } = useLanguage();
  const t = HOME_TRANSLATIONS[language];
  return (
    <>
      <World />
      <Header />
      <main className="scene flex-1 overflow-x-clip">
        <section id="sky" className="sky">
          <div className="wrap sky-words">
            <h1 className="display">{t.hero.title}</h1>
            <p className="lead mx-auto mt-5">{t.hero.body}</p>
            <p className="mt-7 flex flex-wrap items-center justify-center gap-x-5 gap-y-3">
              <a href="#programs" className="btn btn-ink">{t.hero.find}</a>
              <span className="text-ink">{t.hero.call} {PHONE}</span>
            </p>
          </div>
        </section>

        <section id="programs" className="sheet cut courses-sheet">
          <div className="wrap">
            <h2 className="title">{t.programs.title}</h2>
            <p className="lead mt-4">{t.programs.body}</p>
            <CourseCards fly />
          </div>
        </section>

        <div className="photo-band">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/real/writing-arabic.webp" srcSet="/images/real/writing-arabic-s.webp 1100w, /images/real/writing-arabic.webp 2000w" sizes="(max-width: 50rem) 50rem, 100vw" alt="" width={2000} height={1215} loading="lazy" decoding="async" />
        </div>

        <LetterStory />
        <AppAtHome />

        <section id="centre" className="centre cut">
          <div className="wrap centre-grid">
            <div className="centre-window">
              <Image src="/images/classroom_hero.jpg" alt={t.centre.photo} fill sizes="(min-width: 64rem) 54vw, 100vw" className="object-cover" />
            </div>
            <div className="centre-words">
              <h2 className="title">{t.centre.title}</h2>
              <p className="lead mt-4">{t.centre.body}</p>
              <address className="mt-6 not-italic leading-relaxed text-ink">
                <span dir="ltr" className="inline-block text-start">1325 Rue Cartier<br />Saint-Laurent, QC H4L 2N6</span><br />
                <a href={MAP} target="_blank" rel="noopener noreferrer" className="inline-block py-2 font-semibold underline underline-offset-4">{t.centre.map}</a>
              </address>
              <dl className="mt-8 grid grid-cols-2 gap-x-8 gap-y-6">
                {t.centre.stats.map((s) => (
                  <div key={s.label} className="flex flex-col-reverse justify-end">
                    <dt className="leading-snug">{s.label}</dt>
                    <dd className="text-4xl font-semibold leading-tight tracking-tight text-ink">{s.val}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <figure className="centre-room"><Image src="/images/real/classroom-2.webp" alt={t.centre.room} fill sizes="(min-width: 64rem) 54vw, 100vw" className="object-cover" /></figure>
            <figure className="centre-door"><Image src="/images/real/entrance.webp" alt={t.centre.door} fill sizes="(min-width: 64rem) 36vw, 100vw" className="object-cover" /></figure>
          </div>
        </section>

        <section className="sheet cut parents">
          <div className="wrap">
            <h2 className="title">{t.parents.title}</h2>
            <div className="mt-10 grid gap-x-12 gap-y-10 lg:grid-cols-3">
              {t.parents.items.map((p) => (
                <figure key={p.name}>
                  <blockquote className="text-xl leading-[1.55] text-ink">{p.quote}</blockquote>
                  <figcaption className="mt-4">{p.name}</figcaption>
                </figure>
              ))}
            </div>
            <div className="questions">
              <h2 className="title">{t.questions.title}</h2>
              <div className="border-b border-line">
                {t.questions.items.map((x) => (
                  <details key={x.q} className="faq border-t border-line">
                    <summary>{x.q}<span aria-hidden className="faq-mark" /></summary>
                    <p className="max-w-[60ch] pb-6 leading-[1.75]">{x.a}</p>
                  </details>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section id="dusk" className="dusk">
          <div className="wrap sky-words">
            <h2 className="display">{t.closing.title}</h2>
            <p className="lead mx-auto mt-4">{t.closing.body}</p>
            <p className="mt-7"><Link href="/register-now/" className="btn btn-ink">{t.closing.register}</Link></p>
            <p className="mt-4 text-ink">{t.closing.or} {PHONE}</p>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
