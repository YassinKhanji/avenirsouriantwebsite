'use client';

import Link from 'next/link';
import { useMemo, ViewTransition, type ReactNode } from 'react';
import { Closing } from '@/components/Closing';
import { PAPER, PLAIN, WITH_APP } from '@/components/CourseCards';
import Footer from '@/components/Footer';
import Header from '@/components/Header';
import { useLanguage } from '@/contexts/LanguageContext';
import type { CourseData } from '@/data/courses';
import { COURSE_DETAILS_PAGE_TRANSLATIONS } from '@/lib/translations/courseDetailsPage';
import { getLocalizedCourse } from '@/lib/translations/coursesI18n';
import { HOME_TRANSLATIONS } from '@/lib/translations/home';

const digits = (phone: string) => `+1${phone.replace(/\D/g, '')}`;

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-16">
      <h2 className="mb-6 text-[2.2rem] font-semibold leading-tight text-ink">{title}</h2>
      {children}
    </section>
  );
}

function Fold({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <details className="faq border-t border-line">
      <summary className="flex cursor-pointer items-center justify-between gap-6 py-5">
        <span><span className="text-[1.5rem] font-medium leading-snug text-ink">{title}</span>{note && <span className="block text-body">{note}</span>}</span>
        <span aria-hidden className="faq-mark" />
      </summary>
      <div className="pb-6 leading-[1.75]">{children}</div>
    </details>
  );
}

const Dots = ({ items }: { items: string[] }) => (
  <ul className="space-y-3">
    {items.map((x) => <li key={x} className="grid grid-cols-[1.4rem_1fr] leading-relaxed"><span aria-hidden className="mt-[0.6em] size-2 rotate-45 bg-secondary" />{x}</li>)}
  </ul>
);

/** Photographs with people are in daylight; these replaced darker ones. */
const DAYLIGHT: Record<string, string> = { 'arabic-for-non-speakers': 'welcome-words', 'arabic-youth-program': 'children-daylight', 'cybersecurity-for-teens': 'laptop-daylight', 'chess-for-beginners': 'chess-daylight' };

export default function CourseDetailClient({ course: source }: { course: CourseData }) {
  const { language } = useLanguage();
  const t = COURSE_DETAILS_PAGE_TRANSLATIONS[language];
  const home = HOME_TRANSLATIONS[language].programs;
  const c = useMemo(() => getLocalizedCourse(source, language), [source, language]);
  const row = [...home.rows.arabic, ...home.rows.beyond].find((r) => r.slug === source.slug)!;
  const paper = PAPER[source.slug] ?? PLAIN;
  const more = [...c.longDescription.slice(1), ...c.programDescription];
  const facts: [string, ReactNode][] = [
    [t.who, row.who],
    [t.when, <>{row.when.map((w) => <span key={w} className="block">{w}</span>)}{row.soon && <span className="mt-1 flex items-center gap-2 font-medium text-primary"><span aria-hidden className="size-2 rotate-45 bg-secondary" />{home.soon}</span>}</>],
    [t.price, <><span dir="ltr">{row.price}</span> {row.priceNote}</>],
    [t.where, <span key="w" dir="ltr">1325 Rue Cartier, Saint-Laurent</span>],
  ];

  return (
    <>
      <Header />
      <main className="flex-1">
        <div className="course-top" data-dark={paper.dark || undefined} style={{ ['--paper' as string]: paper.color, ['--paper-top' as string]: paper.top }}>
          <div className="wrap course-top-grid">
            <div>
              <Link href="/programs/" className="inline-block py-2 underline underline-offset-4">{t.all}</Link>
              <h1 className="display mt-4 text-balance">{row.name}</h1>
              <p className="lead mt-5">{row.what}</p>
            </div>
            <ViewTransition name={`course-${source.slug}`} share="course" default="none">
              <div className="course-face">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/images/courses/${source.slug}.webp`} srcSet={`/images/courses/${source.slug}-s.webp 640w, /images/courses/${source.slug}.webp 1200w`} sizes="(min-width: 64rem) 34rem, 100vw" alt="" width={1200} height={1500} />
              </div>
            </ViewTransition>
          </div>
        </div>

        <div className="wrap grid items-start gap-x-20 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <aside aria-label={t.facts} className="facts z-10 lg:sticky lg:top-28 lg:order-2">
            <dl className="space-y-4">
              {facts.map(([k, v]) => (
                <div key={k} className="grid grid-cols-[5rem_1fr] gap-3"><dt className="text-muted">{k}</dt><dd className="leading-relaxed text-ink">{v}</dd></div>
              ))}
            </dl>
            {WITH_APP.includes(source.slug) && <Link href="/#app" className="mt-5 block border-t border-line pt-4 font-semibold text-primary underline underline-offset-4 hover:text-ink">{HOME_TRANSLATIONS[language].app.card}</Link>}
            <Link href="/family/register/" className="btn btn-ink mt-7 w-full">{t.register}</Link>
            {!!c.contactPhones?.length && (
              <p className="mt-5 leading-relaxed">{t.questions}<br />
                {c.contactPhones.slice(0, 2).map((p) => <a key={p} href={`tel:${digits(p)}`} dir="ltr" className="me-5 inline-block py-1 font-medium text-primary underline underline-offset-4 hover:text-ink">{p}</a>)}
              </p>
            )}
          </aside>

          <article className="min-w-0 pb-24 pt-14 lg:order-1">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/images/real/${DAYLIGHT[source.slug] ?? source.slug}.webp`} alt="" width={1400} height={934} loading="lazy" decoding="async" className="photo-real mb-10" />
            {row.soon && <p className="mb-10 max-w-[64ch] border-s-4 border-secondary bg-secondary-light px-5 py-4 leading-relaxed text-ink">{t.lastSession}</p>}
            <p className="max-w-[64ch] text-lg leading-[1.8]">{c.longDescription[0]}</p>
            {!!more.length && <div className="mt-8 border-b border-line"><Fold title={t.more}><div className="max-w-[64ch] space-y-4">{more.map((p) => <p key={p}>{p}</p>)}</div></Fold></div>}

            {!!c.levelPrograms?.length && (
              <Part title={t.groups}>
                <ul className="border-b border-line">
                  {c.levelPrograms.map((g) => (
                    <li key={g.title} className="grid gap-x-8 gap-y-1 border-t border-line py-6 sm:grid-cols-[8rem_1fr]">
                      <p className="text-primary sm:pt-1">{g.level}</p>
                      <div><h3 className="text-[1.55rem] font-semibold leading-tight text-ink">{g.title}</h3><p className="mt-2 leading-relaxed">{g.desc}</p></div>
                    </li>
                  ))}
                </ul>
              </Part>
            )}

            {!!c.membershipTiers?.length && (
              <Part title={t.plans}>
                <div className="border-b border-line">
                  {c.membershipTiers.map((m) => (
                    <section key={m.title} className="border-t border-line py-8">
                      <h3 className="text-[1.7rem] font-semibold leading-tight text-ink">{m.title}</h3>
                      <p className="mt-1">{m.tagline}</p>
                      <dl className="my-6 grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-3">
                        {([[t.month, m.price1Month], [t.term, m.price1Session], [t.year, m.price12Months]] as const).map(([k, v]) => v && (
                          <div key={k} className="flex items-baseline justify-between gap-3 sm:block"><dt className="text-muted">{k}</dt><dd dir="auto" className="text-[1.6rem] font-semibold leading-tight text-primary">{v}</dd></div>
                        ))}
                      </dl>
                      <Dots items={[...m.features, ...(m.subTutoring ?? [])]} />
                    </section>
                  ))}
                </div>
              </Part>
            )}

            <Part title={t.learn}><Dots items={c.highlights} /></Part>

            {!!c.curriculumTracks?.length && (
              <Part title={t.weeks}>
                <div className="border-b border-line">{c.curriculumTracks.map((k) => <Fold key={k.title} title={k.title} note={k.subtitle}><Dots items={k.items} /></Fold>)}</div>
              </Part>
            )}

            {!!c.parentChallenges?.length && <Part title={t.helps}><Dots items={c.parentChallenges} /></Part>}

            {!!c.facilities?.length && (
              <Part title={t.tools}>
                <ul className="grid gap-x-10 gap-y-6 sm:grid-cols-2">
                  {c.facilities.map((f) => <li key={f.title}><h3 className="font-medium text-ink">{f.title}</h3>{f.desc && <p className="mt-1 leading-relaxed">{f.desc}</p>}</li>)}
                </ul>
              </Part>
            )}

            {c.teacher && source.slug !== 'homeschooling-support' && (
              <Part title={t.teachers}>
                <h3 className="text-[1.55rem] font-semibold leading-tight text-ink">{c.teacher.name}</h3>
                <p className="text-primary">{c.teacher.title}</p>
                <p className="mt-3 max-w-[64ch] leading-[1.75]">{c.teacher.bio}</p>
              </Part>
            )}

            <Part title={t.details}>
              <dl className="border-b border-line">
                {c.programDetails.map((d) => (
                  <div key={d.label} className="grid gap-x-8 border-t border-line py-4 sm:grid-cols-[12rem_1fr]"><dt className="text-muted">{d.label}</dt><dd className="text-ink">{d.value}</dd></div>
                ))}
              </dl>
            </Part>
          </article>
        </div>
        <Closing />
      </main>
      <Footer />
    </>
  );
}
