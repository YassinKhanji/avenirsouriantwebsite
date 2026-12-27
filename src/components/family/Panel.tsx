'use client';

import { useEffect, useId, useRef, type ReactNode, type TouchEvent } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { Icon } from './drawings';

const CLOSE = { en: 'Close', fr: 'Fermer', ar: 'إغلاق' };

/** Slides up from the bottom of a phone, and goes back down under the finger; a window in the middle of a computer's screen. */
export function Panel({ open, close, title, children }: { open: boolean; close: () => void; title: string; children: ReactNode }) {
  const panel = useRef<HTMLDialogElement>(null), id = useId(), { language } = useLanguage(), from = useRef<number | null>(null);
  useEffect(() => {
    if (open && !panel.current!.open) panel.current!.showModal();
    else if (!open) panel.current!.close();
  }, [open]);
  const pull = (e: TouchEvent, end = false) => {
    if (from.current === null) return;
    const down = Math.max(0, (e.changedTouches[0]?.clientY ?? 0) - from.current), box = panel.current!;
    box.style.translate = end ? '' : `0 ${down}px`; box.style.transition = end ? '' : 'none';
    if (end) { from.current = null; if (down > 90) close(); }
  };
  return (
    <dialog ref={panel} className="fam-sheet" aria-labelledby={id} onClose={close} onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div>
        <header onTouchStart={(e) => { if (innerWidth < 960) from.current = e.touches[0].clientY; }} onTouchMove={(e) => pull(e)} onTouchEnd={(e) => pull(e, true)} onTouchCancel={(e) => pull(e, true)}>
          <h2 id={id}>{title}</h2><button type="button" className="fam-round" aria-label={CLOSE[language]} onClick={close}><Icon name="close" /></button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
