'use client';

import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { HOME_TRANSLATIONS } from '@/lib/translations/home';

const LETTERS = [...'ابتثجحخدذرزسشصضطظعغفقكلمنهوي'];
const VOWELS = [['بَ', 'ba'], ['بِ', 'bi'], ['بُ', 'bu']];
const TALK = ['كَيْفَ حالُكَ؟', 'أَنا بِخَيْرٍ، شُكْرًا.'];
const TEXT = 'في الصَّباحِ أَشْرَبُ الحَليبَ، ثُمَّ أَذْهَبُ إِلى المَدْرَسَةِ.'.split(' ');
const nth = (i: number) => ({ '--i': i }) as CSSProperties;

/** What our courses lead to, each goal shown as the thing itself. The page scrolls as it always does; a goal comes alive in its own
    time once it is in view, and the sun goes down the line beside them. */
export function Goals() {
  const { language } = useLanguage();
  const t = HOME_TRANSLATIONS[language].goals;
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const el = list.current!, sun = el.querySelector<HTMLElement>('.goals-sun')!;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    el.dataset.live = '';
    // the endless upper margin: a goal that a fast flick jumped over counts as seen
    const seen = new IntersectionObserver((all) => all.forEach((e) => { if (e.isIntersecting) { e.target.setAttribute('data-on', ''); seen.unobserve(e.target); } }), { rootMargin: '999999px 0px -28% 0px' });
    el.querySelectorAll('.goal-show').forEach((e) => seen.observe(e));
    let frame = 0, at = -1, last = 0;
    const draw = (time: number) => {
      const r = el.getBoundingClientRect(), goal = Math.max(0, Math.min(1, (innerHeight * 0.55 - r.top) / r.height));
      // the sun follows softly, a little behind the finger
      at = at < 0 ? goal : at + (goal - at) * (1 - Math.exp(-Math.min(0.05, (time - last) / 1000) * 5));
      if (Math.abs(goal - at) < 0.0005) at = goal;
      last = time;
      sun.style.transform = `translateY(${at * (r.height - sun.getBoundingClientRect().height)}px)`;
      el.style.setProperty('--gone', String(at));
      frame = at === goal ? 0 : requestAnimationFrame(draw);
    };
    const later = () => { if (!frame) { last = performance.now(); frame = requestAnimationFrame(draw); } };
    later();
    const size = new ResizeObserver(later);
    size.observe(el);
    addEventListener('scroll', later, { passive: true });
    return () => { seen.disconnect(); size.disconnect(); cancelAnimationFrame(frame); removeEventListener('scroll', later); };
  }, []);

  const ar = (props: { className: string; children: ReactNode }) => <div lang="ar" dir="rtl" aria-hidden {...props} />;
  const shows = [
    ar({ className: 'goal-show show-letters', children: LETTERS.map((l, i) => <span key={l} style={nth(i)}>{l}</span>) }),
    ar({ className: 'goal-show show-vowels', children: VOWELS.map(([l, say], i) => <span key={say} style={nth(i)}><b>{l}</b><i dir="ltr" lang="en">{say}</i></span>) }),
    <div key="talk" className="goal-show show-talk">{TALK.map((line, i) => <p key={line} style={nth(i)}><span lang="ar" dir="rtl">{line}</span><small>{t.talk[i]}</small></p>)}</div>,
    <div key="text" className="goal-show show-text"><p lang="ar" dir="rtl">{TEXT.map((w, i) => <span key={w} style={nth(i)}>{w} </span>)}</p><small>{t.text}</small></div>,
    // eslint-disable-next-line @next/next/no-img-element
    <div key="book" className="goal-show show-book"><img src="/images/real/reading-window.webp" srcSet="/images/real/reading-window-s.webp 900w, /images/real/reading-window.webp 1800w" sizes="(min-width: 64rem) 38rem, 92vw" alt={t.photo} width={1800} height={1200} loading="lazy" decoding="async" /></div>,
  ];
  return (
    <section id="goals" className="goals sheet cut">
      <div className="wrap">
        <h2 className="title">{t.title}</h2>
        <p className="lead mt-4">{t.body}</p>
        <ol ref={list} className="goals-list">
          {/* keyed by place, so that a change of language keeps the rows that are already watched */}
          {t.items.map((g, i) => <li key={i} className="goal"><div className="goal-words"><h3>{g.title}</h3><p>{g.body}</p></div>{shows[i]}</li>)}
          <li className="goals-way" aria-hidden role="presentation">
            <svg className="goals-sun" viewBox="-12 -12 24 24"><circle r="5.4" fill="currentColor" /><path d="M0-8V-11M0 8V11M8 0H11M-8 0H-11M5.7-5.7 7.8-7.8M-5.7-5.7-7.8-7.8M5.7 5.7 7.8 7.8M-5.7 5.7-7.8 7.8" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" /></svg>
          </li>
        </ol>
      </div>
    </section>
  );
}
