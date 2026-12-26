'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';

/** Slides up from the bottom of a phone; a window in the middle of a computer's screen. */
export function Panel({ open, close, title, children }: { open: boolean; close: () => void; title: string; children: ReactNode }) {
  const panel = useRef<HTMLDialogElement>(null), id = useId();
  useEffect(() => {
    if (open && !panel.current!.open) panel.current!.showModal();
    else if (!open) panel.current!.close();
  }, [open]);
  return <dialog ref={panel} className="fam-sheet" aria-labelledby={id} onClose={close} onClick={(e) => { if (e.target === e.currentTarget) close(); }}><div><h2 id={id}>{title}</h2>{children}</div></dialog>;
}
