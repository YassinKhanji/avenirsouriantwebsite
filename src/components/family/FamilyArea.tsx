'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { createContext, use, useEffect, useState, ViewTransition, type ReactNode } from 'react';
import { LivingLogo } from '@/components/LivingLogo';
import { useLanguage, type Language } from '@/contexts/LanguageContext';
import { familyApi } from '@/lib/family/api';
import { FamilyError, type FamilyData } from '@/lib/family/types';
import { FAMILY_WORDS, type FamilyWords } from '@/lib/family/words';
import { Icon } from './drawings';
import { MeetingPanel } from './MeetingPanel';
import { Toast } from './Toast';

interface Area { data: FamilyData; t: FamilyWords; lang: Language; reload: () => Promise<void>; say: (text: string) => void; failed: (e: unknown) => void; openMeeting: () => void }
const FamilyContext = createContext<Area | null>(null);
export const useFamily = () => use(FamilyContext)!;
const PLACES = ['home', 'schedule', 'payments', 'account'] as const;
/** Someone who pressed Register and had to sign in first (by code or by Google) goes on to the registration, not to the home page. */
const AFTER = 'fam-after-sign-in';
const signedOut = (e: unknown) => e instanceof FamilyError && e.code === 'signed_out';

export function FamilyArea({ children }: { children: ReactNode }) {
  const { language: lang } = useLanguage();
  const t = FAMILY_WORDS[lang], router = useRouter();
  const path = usePathname().replace(/\/$/, '');
  const [data, setData] = useState<FamilyData | null>(null);
  const [trouble, setTrouble] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [choosing, setChoosing] = useState(false);
  const [tries, setTries] = useState(0);

  useEffect(() => {
    let wanted = true;
    const read = () => familyApi.load().then((d) => { if (wanted) { setData(d); setTrouble(false); } }, (e) => { if (!wanted) return; if (signedOut(e)) { if (location.pathname.startsWith('/family/register')) sessionStorage.setItem(AFTER, '1'); router.replace('/family/sign-in'); } else setTrouble((had) => had || !document.querySelector('.fam h1')); });
    void read();
    // what the centre changes shows by itself: every minute while the page is looked at, and on coming back to it
    const minute = setInterval(() => { if (!document.hidden) void read(); }, 6e4);
    let left = Date.now();
    const back = () => { if (document.hidden) left = Date.now(); else if (Date.now() - left > 1e4) void read(); };
    document.addEventListener('visibilitychange', back);
    return () => { wanted = false; clearInterval(minute); document.removeEventListener('visibilitychange', back); };
  }, [tries, router]);
  useEffect(() => { if (!toast) return; const timer = setTimeout(() => setToast(null), 5000); return () => clearTimeout(timer); }, [toast]);
  // a first visit starts with the few questions the centre needs
  const newcomer = !!data && (!data.person.name || !data.person.phone), asking = path === '/family/register';
  useEffect(() => {
    if (!data) return;
    const after = sessionStorage.getItem(AFTER); sessionStorage.removeItem(AFTER);
    if ((newcomer || after) && !asking) router.replace('/family/register');
  }, [data, newcomer, asking, router]);

  const failed = (e: unknown) => {
    if (signedOut(e)) return router.replace('/family/sign-in');
    const code = e instanceof FamilyError ? e.code : '';
    setToast(/^slot_|no_such_slot/.test(code) ? t.taken : t.errors[code] ?? t.notSaved);
  };
  const reload = async () => setData(await familyApi.load());
  const here = PLACES.find((p) => p !== 'home' && path.startsWith('/family/' + p)) ?? 'home';
  const links = PLACES.map((p) => ({ p, href: p === 'home' ? '/family' : '/family/' + p, now: p === here ? ('page' as const) : undefined }));
  const area: Area | null = data && (!newcomer || asking) ? { data, t, lang, reload, say: setToast, failed, openMeeting: () => { setToast(null); setChoosing(true); } } : null;
  const brand = <Link href="/" className="fam-brand"><LivingLogo /><span className="sr-only">Avenir Souriant</span></Link>;
  return (
    <div className="fam" data-asking={asking || undefined}>
      <nav aria-label={t.nav.label} className="fam-side">{brand}{links.map((l) => <Link key={l.p} href={l.href} aria-current={l.now}>{t.nav[l.p]}</Link>)}<div><Link href="/family/register" className="btn btn-ink">{t.register}</Link></div></nav>
      <header className="fam-top">{brand}</header>
      <main className="min-w-0 flex-1">
        {trouble ? (
          <div className="fam-page fam-trouble">
            <h1>{t.failed}</h1><p>{t.failedText}</p>
            <button type="button" className="btn btn-ink mt-6" onClick={() => { setTrouble(false); setData(null); setTries(tries + 1); }}>{t.retry}</button>
          </div>
        ) : !area ? (
          <div className="fam-page" role="status"><span className="sr-only">{t.loading}</span><div className="fam-wait"><i /><i /><i /><i /></div></div>
        ) : (
          <FamilyContext value={area}>
            <ViewTransition key={path} default="none" enter="fam-in-view" exit="fam-out-view"><div>{children}</div></ViewTransition>
            <MeetingPanel key={data?.meeting?.id ?? 'none'} open={choosing} close={() => setChoosing(false)} />
          </FamilyContext>
        )}
      </main>
      <nav aria-label={t.nav.label} className="fam-bar">{links.map((l) => <Link key={l.p} href={l.href} aria-current={l.now}><span><Icon name={l.p} /></span>{t.nav[l.p]}</Link>)}</nav>
      <Toast text={toast} />
    </div>
  );
}
