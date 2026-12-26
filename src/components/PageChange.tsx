'use client';

import { usePathname } from 'next/navigation';
import { ViewTransition, type ReactNode } from 'react';

/** Going to another page: the new one opens like the sun of the logo, from the foot of the window.
    The family area counts as one page: inside it only the words change, and what was loaded stays. */
export function PageChange({ children }: { children: ReactNode }) {
  const path = usePathname();
  return <ViewTransition key={/^\/family(\/|$)/.test(path) ? '/family' : path} enter="sunrise" exit="sunset" default="none"><div className="flex min-h-screen flex-col">{children}</div></ViewTransition>;
}
