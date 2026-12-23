import Link, { type LinkProps } from 'next/link';
import type { MouseEventHandler, ReactNode } from 'react';

/** An ordinary link. (It used to cover the screen with a logo for over a second at every click.) */
export function TransitionLink({ children, ...props }: LinkProps & { children: ReactNode; className?: string; href: string; onClick?: MouseEventHandler<HTMLAnchorElement> }) {
  return <Link {...props}>{children}</Link>;
}
