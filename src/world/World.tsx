'use client';

import { useEffect, useRef } from 'react';
import { LivingLogo } from '@/components/LivingLogo';
import type { World as Scene } from './scene';

const ramp = (a: number, b: number, v: number) => Math.max(0, Math.min(1, (v - a) / (b - a)));

/** The scene behind the home page. It stays in place while the page passes over it, and shows again at the end.
 * `#sky` is the first screen, `#dusk` the last: their place on the screen is all it needs to know. */
export function World() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = canvas.current!;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let scene: Scene | null = null, frame = 0, born = 0, gone = false;
    const seen = () => {
      const h = innerHeight, a = document.getElementById('sky')?.getBoundingClientRect(), b = document.getElementById('dusk')?.getBoundingClientRect();
      return { first: !!a && a.bottom > 0, last: !!b && b.top < h, dive: a ? ramp(0, 1, -a.top / Math.max(1, a.height)) : 0, end: b ? ramp(h, 0, b.top) : 0 };
    };
    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      const s = seen();
      el.style.visibility = s.first || s.last ? 'visible' : 'hidden';
      if (!scene || (!s.first && !s.last)) return; // covered by the page: no work at all
      const age = still ? 9 : (now - born) / 1000;
      scene.set({ open: ramp(0.1, 1.5, age), rise: ramp(0.6, 2.7, age), dive: s.last ? 0 : s.dive, end: s.last ? s.end : 0 });
      scene.draw(still ? 0 : now / 1000);
      if (still) cancelAnimationFrame(frame);
    };
    const watch = new ResizeObserver(() => scene?.resize(words()));
    const point = (e: PointerEvent) => { if (e.pointerType === 'mouse' && !still) scene?.set({ x: (e.clientX / innerWidth) * 2 - 1, y: (e.clientY / innerHeight) * 2 - 1 }); };
    const words = () => Math.max(...['sky', 'dusk'].map((id) => { const s = document.getElementById(id), w = s?.querySelector('.sky-words'); return s && w ? (w.getBoundingClientRect().bottom - s.getBoundingClientRect().top) / innerHeight : 0.5; }));
    const resize = () => { scene?.resize(words()); if (still) frame = requestAnimationFrame(draw); };
    import('./scene').then(({ startWorld }) => {
      if (gone) return;
      try { scene = startWorld(el); } catch { el.parentElement!.dataset.still = ''; return; } // no WebGL: the drawn logo takes its place
      watch.observe(document.querySelector('.sky-words')!);
      born = performance.now();
      el.dataset.ready = '';
      frame = requestAnimationFrame(draw);
    });
    if (still) addEventListener('scroll', resize, { passive: true });
    addEventListener('pointermove', point, { passive: true });
    addEventListener('resize', resize);
    return () => { gone = true; watch.disconnect(); cancelAnimationFrame(frame); scene?.stop(); removeEventListener('scroll', resize); removeEventListener('pointermove', point); removeEventListener('resize', resize); };
  }, []);
  return <div aria-hidden className="world"><canvas ref={canvas} /><LivingLogo className="world-still" /></div>;
}
