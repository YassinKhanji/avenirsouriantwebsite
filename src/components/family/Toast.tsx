'use client';

import { useEffect, useRef, type ReactNode } from 'react';

/** A short message above everything, an open panel included (a popover: it joins the top layer after the panel). */
export function Toast({ text, children }: { text?: string | null; children?: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const b = box.current!;
    if (!text) return;
    if (b.matches(':popover-open')) b.hidePopover();
    b.showPopover();
  }, [text]);
  return <div ref={box} role="status" popover="manual" className="fam-toast" data-on={text ? '' : undefined}><span>{text}</span>{children}</div>;
}
