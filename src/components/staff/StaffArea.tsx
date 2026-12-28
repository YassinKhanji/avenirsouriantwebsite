'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { createContext, use, useCallback, useEffect, useState, ViewTransition, type ReactNode } from 'react';
import { Icon } from '@/components/family/drawings';
import { Toast } from '@/components/family/Toast';
import { LivingLogo } from '@/components/LivingLogo';
import { useLanguage, type Language } from '@/contexts/LanguageContext';
import { admin, ApiError } from '@/lib/adminClient';
import { STAFF_WORDS, type StaffWords } from '@/lib/staff/words';
import type { AdminActions } from '@/server/admin/actions';
import type { Role } from '@/server/admin/auth';
import { Door, type Session } from './Door';
import { QuickAdd } from './QuickAdd';
import { Search } from './Search';

interface Area { me: Session; office: boolean; t: StaffWords; lang: Language; say: (text: string, undo?: () => Promise<unknown>) => void; failed: (e: unknown) => void; lost: (e: unknown, blank: boolean) => void; leave: () => void }
const StaffContext = createContext<Area | null>(null);
export const useStaff = () => use(StaffContext)!;

type Answer<A extends keyof AdminActions> = Awaited<ReturnType<AdminActions[A]['run']>>;
/** What was read stays in memory (never on the device), so going back shows it at once while it is read again. */
const seen = new Map<string, unknown>();
/** Reads one action. After any change, `refresh()` reads again everything on the screen. */
export function useRead<A extends keyof AdminActions>(action: A, input: Record<string, unknown> = {}, wanted = true): Answer<A> | null {
  const key = action + JSON.stringify(input), { lost } = useStaff();
  const [, draw] = useState(0);
  useEffect(() => {
    if (!wanted) return;
    let here = true;
    const read = () => admin(action, JSON.parse(key.slice(action.length))).then((d) => { seen.set(key, d); if (here) draw((n) => n + 1); }, (e) => { if (here) lost(e, !seen.has(key)); });
    void read(); readers.add(read);
    return () => { here = false; readers.delete(read); };
  // eslint-disable-next-line react-hooks/exhaustive-deps -- the key holds the action and its input
  }, [key, wanted]);
  return (seen.get(key) as Answer<A> | undefined) ?? null;
}
const readers = new Set<() => Promise<void>>();
export const refresh = () => Promise.all([...readers].map((r) => r()));

const PLACES = [['overview', '/'], ['signups', '/sign-ups'], ['classes', '/classes'], ['meetings', '/meetings'], ['families', '/families']] as const;
const FOR: Record<Role, readonly string[]> = { owner: ['overview', 'signups', 'classes', 'meetings', 'families'], office: ['overview', 'signups', 'classes', 'meetings', 'families'], teacher: ['overview', 'classes'] };

export function StaffArea({ children }: { children: ReactNode }) {
  const { language: lang } = useLanguage(), t = STAFF_WORDS[lang], router = useRouter();
  const [me, setMe] = useState<Session | null>(null);
  const [toast, setToast] = useState<{ text: string; undo?: () => Promise<unknown> } | null>(null);
  useEffect(() => { if (!toast) return; const timer = setTimeout(() => setToast(null), toast.undo ? 7000 : 4500); return () => clearTimeout(timer); }, [toast]);
  const leave = useCallback(() => { seen.clear(); setMe(null); setToast(null); }, []);
  const say = useCallback((text: string, undo?: () => Promise<unknown>) => setToast({ text, undo }), []);
  const failed = useCallback((e: unknown) => {
    const code = e instanceof ApiError ? e.code : 'unavailable';
    if (code === 'signed_out') return leave();
    setToast({ text: t.errors[code] ?? (code.startsWith('invalid') ? t.missing : t.errors.unavailable) });
  }, [t, leave]);
  const [trouble, setTrouble] = useState(false);
  /** A page could not be read: not theirs or gone, back to Today; no connection, a page that says so, or a word when the page is already there. */
  const lost = useCallback((e: unknown, blank: boolean) => {
    const code = e instanceof ApiError ? e.code : '';
    if (code === 'signed_out') leave();
    else if (/^(not_|invalid)/.test(code)) { router.replace('/'); setToast({ text: t.errors[code] ?? t.errors.not_found }); }
    else if (blank) setTrouble(true);
    else setToast({ text: t.troubleText });
  }, [t, leave, router]);
  // what families did meanwhile shows on coming back to the page. No timer here: it would keep an unattended session open
  useEffect(() => {
    if (!me) return;
    let left = Date.now();
    const back = () => { if (document.hidden) left = Date.now(); else if (Date.now() - left > 1e4) void refresh(); };
    document.addEventListener('visibilitychange', back);
    return () => document.removeEventListener('visibilitychange', back);
  }, [me]);
  if (!me) return <Door t={t} open={setMe} />;
  const undo = async () => { const back = toast!.undo!; setToast(null); try { await back(); await refresh(); setToast({ text: t.undone }); } catch (e) { failed(e); } };
  return (
    <StaffContext value={{ me, office: me.role !== 'teacher', t, lang, say, failed, lost, leave }}>
      <div className="fam staff"><Frame>{trouble ? <div className="fam-page fam-trouble"><h1>{t.trouble}</h1><p>{t.troubleText}</p><button type="button" className="btn btn-ink mt-6" onClick={() => setTrouble(false)}>{t.retry}</button></div> : children}</Frame>
        <Toast text={toast?.text}>{toast?.undo && <button type="button" onClick={() => void undo()}>{t.undo}</button>}</Toast>
      </div>
    </StaffContext>
  );
}

function Frame({ children }: { children: ReactNode }) {
  const { me, office, t } = useStaff(), path = usePathname().replace(/\/$/, '') || '/', [seeking, setSeeking] = useState(false), [adding, setAdding] = useState(false);
  const fresh = useRead('overview')?.counts?.newRegistrations ?? 0;
  const part = path === '/' ? 'overview' : path.startsWith('/more') ? 'more' : PLACES.find(([, href]) => href !== '/' && path.startsWith(href))?.[0];
  // "/" or Ctrl K opens the search from any page
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (document.querySelector('dialog[open]')) return; if ((e.key === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !(e.target as HTMLElement).closest('input, textarea, select'))) { e.preventDefault(); setSeeking(true); } };
    addEventListener('keydown', key); return () => removeEventListener('keydown', key);
  }, []);
  const links = PLACES.filter(([p]) => FOR[me.role].includes(p)).map(([p, href]) => ({ p, href, now: p === part ? ('page' as const) : undefined, icon: <Icon name={p === 'overview' ? 'home' : p} />, count: p === 'signups' && office && fresh > 0 && <i className="fam-count">{fresh}</i> }));
  const brand = <Link href="/" className="fam-brand"><LivingLogo /><span className="sr-only">Avenir Souriant</span></Link>, on = part === 'more' ? ('page' as const) : undefined;
  return (
    <>
      <nav aria-label={t.menu} className="fam-side">{brand}
        {links.map((l) => <Link key={l.p} href={l.href} aria-current={l.now}>{t[l.p]}{l.count}</Link>)}
        <div><button type="button" className="fam-round" aria-label={t.search} title={`${t.search} ( / )`} onClick={() => setSeeking(true)}><Icon name="search" /></button><Link href="/more" className="fam-round" aria-label={`${t.more}, ${me.name}`} title={t.more} aria-current={on}><Icon name="account" /></Link>{office && <button type="button" className="btn btn-ink" onClick={() => setAdding(true)}>{t.add}</button>}</div>
      </nav>
      <header className="fam-top">{brand}<button type="button" className="fam-round" aria-label={t.search} onClick={() => setSeeking(true)}><Icon name="search" /></button>{office && <button type="button" className="fam-round" aria-label={t.add} onClick={() => setAdding(true)}><Icon name="plus" /></button>}<Link href="/more" className="fam-round" aria-label={t.more} aria-current={on}><Icon name="account" /></Link></header>
      {/* a list and the line opened from it are one place: only its right side changes */}
      <main><ViewTransition key={path.startsWith('/sign-ups') ? 'sign-ups' : path} default="none" enter="fam-in-view" exit="fam-out-view"><div>{children}</div></ViewTransition></main>
      <nav aria-label={t.menu} className="fam-bar">{links.map((l) => <Link key={l.p} href={l.href} aria-current={l.now}><span>{l.icon}{l.count}</span>{t[l.p]}</Link>)}</nav>
      <Search open={seeking} close={() => setSeeking(false)} />
      {office && <QuickAdd open={adding} close={() => setAdding(false)} />}
    </>
  );
}
