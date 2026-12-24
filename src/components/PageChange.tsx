'use client';

import { usePathname } from 'next/navigation';
import { ViewTransition, type ReactNode } from 'react';

/** Going to another page: the new one opens like the sun of the logo, from the foot of the window. */
export function PageChange({ children }: { children: ReactNode }) {
  return <ViewTransition key={usePathname()} enter="sunrise" exit="sunset" default="none"><div className="flex min-h-screen flex-col">{children}</div></ViewTransition>;
}
