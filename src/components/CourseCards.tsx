'use client';

import Link from 'next/link';
import { startTransition, useEffect, useRef, useState, ViewTransition, type PointerEvent } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { HOME_TRANSLATIONS, type AgeGroup, type ProgramRow } from '@/lib/translations/home';

const AGES: AgeGroup[] = ['all', 'kids', 'tweens', 'teens', 'adults'];
/** Which paper each course is printed on: `dark` papers carry white words. */
export const PAPER: Record<string, { color: string; top: string; dark?: boolean }> = {
  'arabic-youth-program': { color: '#e5a842', top: '#db9937' },
  'arabic-for-non-speakers': { color: '#2b594e', top: '#214a41', dark: true },
  'homeschooling-support': { color: '#c7d4c9', top: '#b9cbbf' },
  'cybersecurity-for-teens': { color: '#2f806b', top: '#1c7160', dark: true },
  'chess-for-beginners': { color: '#e6dfce', top: '#dfd7c4' },
};

/** The paper of a course that has none of its own yet. */
export const PLAIN = { color: '#c7d4c9', top: '#b9cbbf', dark: undefined };

/** The card leans towards the pointer, and its picture a little more than its words. */
function lean(e: PointerEvent<HTMLElement>) {
  if (e.pointerType !== 'mouse') return;
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--mx', (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3));
  e.currentTarget.style.setProperty('--my', (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3));
}
const rest = (e: PointerEvent<HTMLElement>) => { e.currentTarget.style.setProperty('--mx', '0'); e.currentTarget.style.setProperty('--my', '0'); };

/** The two Arabic courses come with the app. */
export const WITH_APP = ['arabic-youth-program', 'arabic-for-non-speakers'];

function Card({ row, soon, app, Name }: { row: ProgramRow; soon: string; app: string; Name: 'h2' | 'h3' }) {
  const paper = PAPER[row.slug] ?? PLAIN;
  return (
    <article className="course" data-dark={paper.dark || undefined} style={{ ['--paper' as string]: paper.color }} onPointerMove={lean} onPointerLeave={rest}>
      <ViewTransition name={`course-${row.slug}`} share="course" default="none">
        <div className="course-face">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/images/courses/${row.slug}-s.webp`} srcSet={`/images/courses/${row.slug}-s.webp 640w, /images/courses/${row.slug}.webp 1200w`} sizes="(min-width: 64rem) 26rem, (min-width: 40rem) 46vw, 92vw" alt="" width={640} height={800} loading="lazy" decoding="async" />
        </div>
      </ViewTransition>
      <div className="course-words">
        <p>{row.who}</p>
        <Name><Link href={`/programs/${row.slug}/`}>{row.name}</Link></Name>
      </div>
      <div className="course-foot">
        <p className="course-when">{row.soon ? <b>{soon}</b> : row.when.map((w) => <span key={w}>{w}</span>)}</p>
        <p className="course-price"><b dir="ltr">{row.price}</b> {row.priceNote}</p>
        {WITH_APP.includes(row.slug) && <p className="course-app">{app}</p>}
      </div>
    </article>
  );
}

/** How many courses the home page shows; the others wait on the programs page. */
const ON_HOME = 3;

/** The courses as cards, with a filter by age. On the home page (`fly`), only the first open ones, which come out of the open book
    behind the page and land in their places as one scrolls, then a button to all of them. */
export function CourseCards({ fly = false, heading = 'h3' }: { fly?: boolean; heading?: 'h2' | 'h3' }) {
  const { language } = useLanguage();
  const t = HOME_TRANSLATIONS[language].programs;
  const [age, setAge] = useState<AgeGroup>('all');
  const grid = useRef<HTMLUListElement>(null);
  const rows = [...t.rows.arabic, ...t.rows.beyond];
  const shown = fly ? rows.filter((r) => !r.soon).slice(0, ON_HOME) : rows.filter((r) => age === 'all' || r.ages.includes(age));

  useEffect(() => {
    const el = grid.current!;
    if (!fly || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let frame = 0, at = -1;
    const draw = () => {
      const h = innerHeight, w = innerWidth, r = el.getBoundingClientRect(), wide = w >= 640;
      const goal = Math.max(0, Math.min(1, (h * 1.02 - r.top) / (h * (wide ? 0.86 : 0.6))));
      at = at < 0 ? goal : at + (goal - at) * 0.16;
      if (Math.abs(goal - at) < 0.0005) at = goal;
      [...el.children].forEach((c, i) => {
        const li = c as HTMLElement;
        const k = Math.max(0, Math.min(1, (at - i * (wide ? 0.05 : 0.02)) / 0.74)), e = 1 - (1 - k) ** 3;
        if (k >= 1) { li.style.transform = ''; li.style.opacity = ''; return; }
        // from the fold of the book, low in the middle of the window, to the card's own place
        const dx = (w / 2 - (r.left + li.offsetLeft + li.offsetWidth / 2)) * (1 - e), dy = (h * 0.74 - (r.top + li.offsetTop + li.offsetHeight / 2)) * (1 - e) - Math.sin(e * Math.PI) * h * 0.12;
        li.style.transform = `perspective(1400px) translate3d(${dx}px, ${dy}px, 0) rotateX(${(1 - e) * 58}deg) rotateZ(${(1 - e) * (i % 2 ? -1 : 1) * (14 + i * 5)}deg) scale(${0.12 + 0.88 * e})`;
        li.style.opacity = String(Math.min(1, k * 7));
      });
      frame = at === goal ? 0 : requestAnimationFrame(draw);
    };
    const later = () => { frame ||= requestAnimationFrame(draw); };
    draw();
    addEventListener('scroll', later, { passive: true });
    addEventListener('resize', later);
    return () => { cancelAnimationFrame(frame); removeEventListener('scroll', later); removeEventListener('resize', later); };
  }, [fly, age, language]);

  return (
    <>
      {!fly && <fieldset className="mt-8">
        <legend className="mb-3">{t.ageLabel}</legend>
        <div className="flex flex-wrap gap-2">
          {AGES.map((a) => (
            <label key={a} className="age">
              <input type="radio" name="age" value={a} checked={age === a} onChange={() => startTransition(() => setAge(a))} className="sr-only" />
              {t.ages[a]}
            </label>
          ))}
        </div>
      </fieldset>}
      <ul ref={grid} className="courses" aria-live={fly ? undefined : 'polite'}>
        {shown.map((r) => (
          <ViewTransition key={r.slug} name={`place-${r.slug}`} default="none" update="place" enter="place" exit="place">
            <li><Card row={r} soon={t.soon} app={HOME_TRANSLATIONS[language].app.card} Name={heading} /></li>
          </ViewTransition>
        ))}
        {(fly || shown.length % 3 !== 0) && <li className="talk" data-fourth={fly || undefined}><p>{HOME_TRANSLATIONS[language].closing.or}</p><a href="tel:+15145815305" dir="ltr">(514) 581-5305</a></li>}
      </ul>
      {fly && <p className="mt-9 text-center"><Link href="/programs/" className="btn btn-ink">{t.all}</Link></p>}
    </>
  );
}
