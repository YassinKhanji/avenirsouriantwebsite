'use client';

import { useEffect, useRef } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { HOME_TRANSLATIONS } from '@/lib/translations/home';

const between = (a: number, b: number, v: number) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); };

/** Letters become a sentence while one scrolls: they join into باب, then two words make the sentence. */
export function LetterStory() {
  const { language } = useLanguage();
  const t = HOME_TRANSLATIONS[language].method;
  const track = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = track.current!;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    el.dataset.live = '';
    const steps = [...el.querySelectorAll<HTMLElement>('[data-step]')], scenes = [...el.querySelectorAll<HTMLElement>('[data-scene]')];
    const parts = [...el.querySelectorAll<HTMLElement>('[data-part]')], words = [...el.querySelectorAll<HTMLElement>('[data-word]')];
    const joined = el.querySelector<HTMLElement>('[data-joined]')!;
    // the letters start as far apart as their half of the page allows
    const row = parts[0].parentElement!, sheet = el.querySelector<HTMLElement>('.letters-sheet')!;
    const stage = el.querySelector<HTMLElement>('.letters-stage')!;
    let frame = 0, at = -1, apart = 0, wide = innerWidth;
    const measure = () => { apart = Math.max(0, Math.min(parseFloat(getComputedStyle(row).fontSize) * 0.62, (sheet.clientWidth - row.offsetWidth) / 2)); };
    const draw = () => {
      const r = el.getBoundingClientRect(), goal = steps.length * Math.max(0, Math.min(1, -r.top / Math.max(1, r.height - stage.offsetHeight)));
      at = at < 0 ? goal : at + (goal - at) * 0.14;
      if (Math.abs(goal - at) < 0.001) at = goal;
      const now = Math.min(steps.length - 1, Math.floor(at + 0.02));
      steps.forEach((s, i) => { s.toggleAttribute('data-on', i === now); s.style.setProperty('--done', String(Math.max(0, Math.min(1, at - i)))); });
      scenes.forEach((s, i) => {
        const come = i ? between(i - 0.02, i + 0.16, at) : 1, go = i < scenes.length - 1 ? between(i + 0.86, i + 1, at) : 0;
        s.style.opacity = String(Math.min(come, 1 - go)); s.style.transform = `translateY(${(1 - come) * 36 - go * 36}px)`;
      });
      const near = between(0.15, 0.6, at), one = between(0.58, 0.66, at);
      parts.forEach((p, i) => { p.style.transform = `translateX(${(1 - i) * (1 - near) * apart}px)`; p.style.opacity = String(1 - one); });
      joined.style.opacity = String(one);
      words.forEach((w, i) => { const k = between(1.1 + i * 0.22, 1.4 + i * 0.22, at); w.style.opacity = String(k); w.style.transform = `translateY(${(1 - k) * 44}px)`; });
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
          <p data-scene className="letters-join"><span className="letters-parts"><span data-part>ب</span><span data-part>ا</span><span data-part>ب</span></span><span data-joined>باب</span></p>
          <p data-scene className="letters-small"><span data-word>اَلْبابُ</span><span data-word>كَبيرٌ</span></p>
        </div>
      </div>
    </section>
  );
}
