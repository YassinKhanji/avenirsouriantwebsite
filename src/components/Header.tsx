'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { useLanguage } from '@/contexts/LanguageContext';
import { COMMON_TRANSLATIONS } from '@/lib/translations/common';

export default function Header() {
  const pathname = usePathname();
  const { language } = useLanguage();
  const t = COMMON_TRANSLATIONS[language];
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const links = [
    { label: t.nav.programs, href: '/programs/' },
    { label: t.nav.centre, href: '/#centre' },
    { label: t.nav.contact, href: '/register/' },
  ];

  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); toggle.current?.focus(); } };
    addEventListener('keydown', close);
    return () => removeEventListener('keydown', close);
  }, [open]);

  const current = (href: string) => (pathname.startsWith(href) ? 'page' : undefined);
  return (
    <header className="sticky top-0 z-50 border-b border-line bg-white">
      <div className="wrap flex h-[4.75rem] items-center gap-6 sm:h-[5.5rem]">
        <Link href="/" className="flex shrink-0 items-center gap-3" onClick={() => setOpen(false)}>
          <Image src="/images/logo.png" alt="" width={667} height={392} className="h-11 w-auto sm:h-14" priority />
          <span className="font-heading text-[1.45rem] font-semibold leading-none text-ink max-[26rem]:sr-only sm:text-[1.7rem]">{t.brandName}</span>
        </Link>
        <nav aria-label={t.nav.menu} className="ms-auto hidden items-center gap-8 lg:flex">
          {links.map((l) => (
            <Link key={l.href} href={l.href} aria-current={current(l.href)} className="py-3 text-ink underline-offset-8 hover:underline aria-[current]:text-primary aria-[current]:underline aria-[current]:decoration-2">{l.label}</Link>
          ))}
        </nav>
        <LanguageSwitcher className="hidden lg:flex" />
        <Link href="/register-now/" className="btn btn-sun btn-small ms-auto lg:ms-0">{t.nav.register}</Link>
        <button ref={toggle} type="button" aria-expanded={open} aria-controls="menu" aria-label={t.nav.menu} onClick={() => setOpen(!open)} className="-me-2 grid size-12 cursor-pointer place-items-center text-ink lg:hidden">
          <svg aria-hidden viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d={open ? 'M6 6l12 12M18 6L6 18' : 'M4 8h16M4 16h16'} /></svg>
        </button>
      </div>
      <div id="menu" hidden={!open} className="border-t border-line bg-white lg:!hidden">
        <nav aria-label={t.nav.menu} className="wrap pb-6 pt-2">
          {links.map((l) => (
            <Link key={l.href} href={l.href} aria-current={current(l.href)} onClick={() => setOpen(false)} className="block border-b border-line py-4 font-heading text-[1.6rem] leading-none text-ink aria-[current]:text-primary">{l.label}</Link>
          ))}
          <div className="mt-4 flex items-center justify-between">
            <a href="tel:+15145815305" dir="ltr" className="py-3 font-medium text-primary">(514) 581-5305</a>
            <LanguageSwitcher />
          </div>
        </nav>
      </div>
    </header>
  );
}
