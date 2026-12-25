'use client';

import { useEffect, useRef } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { HOME_TRANSLATIONS } from '@/lib/translations/home';

const between = (a: number, b: number, v: number) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); };

/** Letters become a sentence while one scrolls: they join into باب, which takes its place in the sentence beside a word still to come.
    The page is never empty, and the edge of the next section always shows below. */
export function LetterStory() {
  const { language } = useLanguage();
  const t = HOME_TRANSLATIONS[language].method;
  const track = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = track.current!;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    el.dataset.live = '';
    const steps = [...el.querySelectorAll<HTMLElement>('[data-step]')];
    const parts = [...el.querySelectorAll<HTMLElement>('[data-part]')], words = [...el.querySelectorAll<HTMLElement>('[data-word]')];
    const joined = el.querySelector<HTMLElement>('[data-joined]')!, next = el.querySelector<HTMLElement>('.letters-next')!;
    const way = el.querySelector<HTMLElement>('.letters-way')!, sun = way.querySelector('svg')!;
    // the letters start as far apart as their half of the page allows
    const row = parts[0].parentElement!, sheet = el.querySelector<HTMLElement>('.letters-sheet')!;
    const stage = el.querySelector<HTMLElement>('.letters-stage')!;
    let frame = 0, at = -1, apart = 0, small = 1, aside = 0, wide = innerWidth;
    const left = (e: HTMLElement | null) => { let x = 0; for (; e; e = e.offsetParent as HTMLElement | null) x += e.offsetLeft; return x; };
    const size = (e: HTMLElement) => parseFloat(getComputedStyle(e).fontSize);
    const measure = () => {
      apart = Math.max(0, Math.min(size(row) * 0.62, (sheet.clientWidth - row.offsetWidth) / 2));
      // باب ends اَلْبابُ: at the sentence's size, with their left edges together, it lies exactly on it
      small = size(words[0]) / size(joined);
      aside = left(words[0]) - (left(joined) + (joined.offsetWidth * (1 - small)) / 2);
    };
    const draw = () => {
      const r = el.getBoundingClientRect(), goal = steps.length * Math.max(0, Math.min(1, -r.top / Math.max(1, r.height - stage.offsetHeight)));
      at = at < 0 ? goal : at + (goal - at) * 0.14;
      if (Math.abs(goal - at) < 0.001) at = goal;
      const now = Math.min(steps.length - 1, Math.floor(at + 0.02));
      steps.forEach((s, i) => { s.toggleAttribute('data-on', i === now); s.style.setProperty('--done', String(Math.max(0, Math.min(1, at - i)))); });
      const near = between(0.15, 0.6, at), one = between(0.58, 0.66, at);
      parts.forEach((p, i) => { p.style.transform = `translateX(${(1 - i) * (1 - near) * apart}px)`; p.style.opacity = String(1 - one); });
      const go = between(0.86, 1.16, at), there = between(1.14, 1.24, at);
      joined.style.opacity = there < 1 ? String(one) : '0';
      joined.style.transform = `translateX(${go * aside}px) scale(${1 + (small - 1) * go})`;
      words[0].style.opacity = String(there);
      const last = between(1.32, 1.62, at);
      words[1].style.opacity = String(0.24 * between(1, 1.16, at) + 0.76 * last);
      words[1].style.transform = `translateY(${(1 - last) * 14}px)`;
      sun.style.transform = `translateY(${(at / steps.length) * (way.offsetHeight - sun.clientHeight)}px)`;
      way.style.setProperty('--gone', String(at / steps.length));
      next.style.transform = `translateY(${(1 - at / steps.length) * 1.5}rem)`;
      frame = at === goal ? 0 : requestAnimationFrame(draw);
    };
    const later = () => { frame ||= requestAnimationFrame(draw); };
    const resized = () => { measure(); at = -1; later(); };
    // a phone's address bar comes and goes while one scrolls and calls it a resize: only a new width is one
    const turned = () => { if (innerWidth !== wide) { wide = innerWidth; resized(); } };
    measure();
    draw();
    let gone = false;
    document.fonts.ready.then(() => { if (!gone) resized(); });
    addEventListener('scroll', later, { passive: true });
    addEventListener('resize', turned);
    return () => { gone = true; removeEventListener('resize', turned); cancelAnimationFrame(frame); removeEventListener('scroll', later); };
  }, [language]);

  return (
    <section ref={track} className="letters cut">
      <div className="letters-stage wrap">
        <div>
          <h2 className="title">{t.title}</h2>
          <p className="lead mt-4">{t.body}</p>
          <ol className="letters-steps">
            {t.steps.map((s) => <li key={s.title} data-step><h3>{s.title}</h3><p>{s.body}</p></li>)}
          </ol>
        </div>
        <div className="letters-sheet" lang="ar" dir="rtl" aria-hidden>
          <p className="letters-join"><span className="letters-parts"><span data-part>ب</span><span data-part>ا</span><span data-part>ب</span></span><span data-joined>باب</span></p>
          <p className="letters-small"><span data-word>اَلْبابُ</span><span data-word>كَبيرٌ</span></p>
        </div>
        {/* the logo's sun goes down the page as one scrolls, and sets behind the next section */}
        <span className="letters-way" aria-hidden>
          <svg viewBox="-12 -12 24 24">
            <circle r="5" fill="currentColor" />
            <path d="M0-7.5V-11M0 7.5V11M7.5 0H11M-7.5 0H-11M5.3-5.3 7.8-7.8M-5.3-5.3-7.8-7.8M5.3 5.3 7.8 7.8M-5.3 5.3-7.8 7.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </span>
        <a href="#app" className="letters-next cut">
          {t.next}
          <svg aria-hidden viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M12 4v15M5.5 12.5 12 19l6.5-6.5" /></svg>
        </a>
      </div>
    </section>
  );
}
