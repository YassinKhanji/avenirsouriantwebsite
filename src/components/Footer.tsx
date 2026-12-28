'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ThemeSwitch } from '@/components/ThemeSwitch';
import { useLanguage } from '@/contexts/LanguageContext';
import { COMMON_TRANSLATIONS } from '@/lib/translations/common';
import { PRIVACY_PAGE } from '@/lib/translations/privacyPage';
import { TERMS_PAGE } from '@/lib/translations/termsPage';

const line = 'underline-offset-4 hover:underline';

export default function Footer() {
  const { language } = useLanguage();
  const t = COMMON_TRANSLATIONS[language];
  return (
    <footer className="border-t border-white/20 bg-pine text-white">
      <div className="wrap grid gap-x-16 gap-y-10 py-14 md:grid-cols-[1.3fr_1fr_0.8fr]">
        <div>
          <Image src="/images/logo.png" alt="" width={667} height={392} className="h-16 w-auto brightness-0 invert" />
          <p className="mt-4 text-xl font-semibold leading-none">{t.brandName}</p>
          <p className="mt-4 leading-relaxed"><span dir="ltr">1325 Rue Cartier, Saint-Laurent, QC H4L 2N6</span><br />
            <a href="https://maps.google.com/?q=1325+Rue+Cartier,+Saint-Laurent,+QC+H4L+2N6" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">{t.footer.viewMap}</a>
          </p>
        </div>
        <div>
          <h2 className="text-lg font-semibold leading-none">{t.footer.questions}</h2>
          <ul className="mt-4 space-y-2" >
            <li><a href="tel:+15145815305" dir="ltr" className={line}>(514) 581-5305</a></li>
            <li><a href="tel:+14387651289" dir="ltr" className={line}>(438) 765-1289</a></li>
            <li><a href="mailto:administration@avenirsouriant.com" dir="ltr" className={`${line} break-all`}>administration@avenirsouriant.com</a></li>
          </ul>
          <div className="-ms-3 mt-4 flex">
              <a href="https://www.facebook.com/profile.php?id=61573071398618" target="_blank" rel="noopener noreferrer" className="grid size-11 place-items-center text-white/85 hover:text-white" aria-label="Facebook">
                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M18 2h-3a5 5 0 00-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 011-1h3z"></path></svg>
              </a>
              <a href="https://www.linkedin.com/company/avenir-souriant/" target="_blank" rel="noopener noreferrer" className="grid size-11 place-items-center text-white/85 hover:text-white" aria-label="LinkedIn">
                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z"/></svg>
              </a>
              <a href="https://www.instagram.com/avenir.souriant/" target="_blank" rel="noopener noreferrer" className="grid size-11 place-items-center text-white/85 hover:text-white" aria-label="Instagram">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24"><rect width="20" height="20" x="2" y="2" rx="5" ry="5"></rect><path d="M16 11.37A4 4 0 1112.63 8 4 4 0 0116 11.37zm1.5-4.87h.01"></path></svg>
              </a>
              <a href="https://www.tiktok.com/@avenirsouriant" target="_blank" rel="noopener noreferrer" className="grid size-11 place-items-center text-white/85 hover:text-white" aria-label="TikTok">
                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/></svg>
              </a>
          </div>
        </div>
        <nav aria-label={t.footer.quickLinks}>
          <h2 className="text-lg font-semibold leading-none">{t.footer.quickLinks}</h2>
          <ul className="mt-4 space-y-2">
            <li><Link href="/programs/" className={line}>{t.nav.programs}</Link></li>
            <li><Link href="/#centre" className={line}>{t.nav.centre}</Link></li>
            <li><Link href="/register/" className={line}>{t.nav.contact}</Link></li>
            <li><Link href="/family/register/" className={line}>{t.nav.register}</Link></li>
          </ul>
        </nav>
      </div>
      <div className="wrap flex flex-wrap items-center gap-x-8 pb-8 text-[0.95rem] text-white/80">
        <p suppressHydrationWarning>© {new Date().getFullYear()} {t.brandName}. {t.footer.copyright}</p>
        <Link href="/privacy/" className="inline-flex min-h-11 items-center text-white underline underline-offset-4">{PRIVACY_PAGE[language].title}</Link>
        <Link href="/terms/" className="inline-flex min-h-11 items-center text-white underline underline-offset-4">{TERMS_PAGE[language].title}</Link>
        <ThemeSwitch className="theme-pick -mx-4 text-white sm:ms-auto" />
      </div>
    </footer>
  );
}
