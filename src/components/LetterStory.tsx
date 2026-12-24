'use client';

import { useEffect, useRef } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { HOME_TRANSLATIONS } from '@/lib/translations/home';

const between = (a: number, b: number, v: number) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); };

/** A letter becomes a sentence while one scrolls: ب, its three vowels, the letters that join into باب, then the sentence. */
export function LetterStory() {
  const { language } = useLanguage();
  const t = HOME_TRANSLATIONS[language].method;
  const track = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = track.current!;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    el.dataset.live = '';
    const steps = [...el.querySelectorAll<HTMLElement>('[data-step]')], scenes = [...el.querySelectorAll<HTMLElement>('[data-scene]')];
    const vowels = [...el.querySelectorAll<HTMLElement>('[data-vowel]')], parts = [...el.querySelectorAll<HTMLElement>('[data-part]')], words = [...el.querySelectorAll<HTMLElement>('[data-word]')];
    const joined = el.querySelector<HTMLElement>('[data-joined]')!;
    let frame = 0, at = -1;
    const draw = () => {
      const r = el.getBoundingClientRect(), goal = 4 * Math.max(0, Math.min(1, -r.top / Math.max(1, r.height - innerHeight)));
      at = at < 0 ? goal : at + (goal - at) * 0.14;
      if (Math.abs(goal - at) < 0.001) at = goal;
      const now = Math.min(3, Math.floor(at + 0.02));
      steps.forEach((s, i) => { s.toggleAttribute('data-on', i === now); s.style.setProperty('--done', String(Math.max(0, Math.min(1, at - i)))); });
      scenes.forEach((s, i) => {
        const come = i ? between(i - 0.02, i + 0.16, at) : 1, go = i < 3 ? between(i + 0.86, i + 1, at) : 0;
        s.style.opacity = String(Math.min(come, 1 - go)); s.style.transform = `translateY(${(1 - come) * 36 - go * 36}px)`;
      });
      vowels.forEach((v, i) => { const k = between(1.1 + i * 0.2, 1.35 + i * 0.2, at); v.style.opacity = String(k); v.style.transform = `translateY(${(1 - k) * -40}px)`; });
      const near = between(2.15, 2.6, at), one = between(2.58, 2.66, at);
      parts.forEach((p, i) => { p.style.transform = `translateX(${(1 - i) * (1 - near) * 0.62}em)`; p.style.opacity = String(1 - one); });
      joined.style.opacity = String(one);
      words.forEach((w, i) => { const k = between(3.1 + i * 0.22, 3.4 + i * 0.22, at); w.style.opacity = String(k); w.style.transform = `translateY(${(1 - k) * 44}px)`; });
      frame = at === goal ? 0 : requestAnimationFrame(draw);
    };
    const later = () => { frame ||= requestAnimationFrame(draw); };
    draw();
    addEventListener('scroll', later, { passive: true });
    addEventListener('resize', later);
    return () => { cancelAnimationFrame(frame); removeEventListener('scroll', later); removeEventListener('resize', later); };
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
          <p data-scene>ب</p>
          <p data-scene><span data-vowel>بَ</span><span data-vowel>بِ</span><span data-vowel>بُ</span></p>
          <p data-scene className="letters-join"><span className="letters-parts"><span data-part>ب</span><span data-part>ا</span><span data-part>ب</span></span><span data-joined>باب</span></p>
          <p data-scene className="letters-small"><span data-word>اَلْبابُ</span><span data-word>كَبيرٌ</span></p>
        </div>
      </div>
    </section>
  );
}
