'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { LivingLogo } from '@/components/LivingLogo';
import { ThemeButton, ThemeSwitch } from '@/components/ThemeSwitch';
import { useLanguage } from '@/contexts/LanguageContext';
import { COMMON_TRANSLATIONS } from '@/lib/translations/common';

export default function Header() {
  const pathname = usePathname();
  const { language } = useLanguage();
  const t = COMMON_TRANSLATIONS[language];
  const [open, setOpen] = useState(false);
  const bar = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const links = [
    { label: t.nav.programs, href: '/programs/' },
    { label: t.nav.centre, href: '/#centre' },
    { label: t.nav.contact, href: '/register/' },
    { label: t.nav.account, href: '/family/' },
  ];

  // Chrome and in-app browsers on an iPhone resize the page itself when their bars slide away, and even svh moves:
  // every tall section keeps the height it opened with until the screen is turned
  useLayoutEffect(() => {
    let wide = 0;
    const lock = () => {
      if (innerWidth === wide) return;
      wide = innerWidth;
      document.documentElement.style.setProperty('--tall', `${document.documentElement.clientHeight / 100}px`);
    };
    // a computer's window has no such bars, and may be resized at will
    if (!matchMedia('(pointer: coarse)').matches) return;
    lock();
    addEventListener('resize', lock);
    return () => removeEventListener('resize', lock);
  }, []);

  // the sun in the logo stands as high as the page has been read
  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      const room = document.documentElement.scrollHeight - innerHeight;
      bar.current?.style.setProperty('--day', String(room > 200 ? 0.5 + 0.5 * Math.min(1, scrollY / room) : 1));
      bar.current?.toggleAttribute('data-paper', scrollY > 24);
    };
    const later = () => { frame ||= requestAnimationFrame(read); };
    read();
    addEventListener('scroll', later, { passive: true });
    addEventListener('resize', later);
    return () => { cancelAnimationFrame(frame); removeEventListener('scroll', later); removeEventListener('resize', later); };
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); toggle.current?.focus(); } };
    addEventListener('keydown', close);
    return () => removeEventListener('keydown', close);
  }, [open]);

  const current = (href: string) => (pathname.startsWith(href) ? 'page' : undefined);
  return (
    <header ref={bar} data-open={open || undefined} className="site-head">
      <div className="wrap flex h-[4.5rem] items-center gap-5 sm:h-20">
        <Link href="/" className="me-auto flex min-h-11 items-center gap-3" onClick={() => setOpen(false)}>
          <LivingLogo className="h-11 w-auto sm:h-[3.25rem]" />
          <span className="text-[1.05rem] font-semibold tracking-tight text-ink max-[23rem]:sr-only sm:text-xl">{t.brandName}</span>
        </Link>
        <nav aria-label={t.nav.menu} className="hidden items-center gap-6 lg:flex xl:gap-8">
          {links.map((l) => <Link key={l.href} href={l.href} aria-current={current(l.href)} className="nav-link">{l.label}</Link>)}
        </nav>
        <div className="hidden items-center lg:flex"><LanguageSwitcher /><ThemeButton className="grid" /></div>
        <Link href="/family/register/" className="btn btn-ink btn-small">{t.nav.register}</Link>
        <button ref={toggle} type="button" aria-expanded={open} aria-controls="menu" aria-label={t.nav.menu} onClick={() => setOpen(!open)} className="-me-2 grid size-12 cursor-pointer place-items-center text-ink lg:hidden">
          <svg aria-hidden viewBox="0 0 24 24" className="menu-mark size-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 8h16" /><path d="M4 16h16" /></svg>
        </button>
      </div>
      <div id="menu" inert={!open} className="menu lg:hidden">
        <nav aria-label={t.nav.menu} className="wrap min-h-0 overflow-hidden">
          {links.map((l) => <Link key={l.href} href={l.href} aria-current={current(l.href)} onClick={() => setOpen(false)} className="block border-b border-ink/15 py-4 text-2xl font-semibold tracking-tight text-ink">{l.label}</Link>)}
          <div className="flex items-center justify-between pb-6 pt-4">
            <a href="tel:+15145815305" dir="ltr" className="py-3 font-medium text-ink underline underline-offset-4">(514) 581-5305</a>
            <LanguageSwitcher />
          </div>
          <ThemeSwitch className="theme-pick -mx-4 pb-6 text-ink" />
        </nav>
      </div>
    </header>
  );
}
