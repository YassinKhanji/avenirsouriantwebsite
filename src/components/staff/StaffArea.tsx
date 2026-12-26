'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { createContext, use, useCallback, useEffect, useState, ViewTransition, type ReactNode } from 'react';
import { Icon as FamilyIcon } from '@/components/family/drawings';
import { LivingLogo } from '@/components/LivingLogo';
import { useLanguage, type Language } from '@/contexts/LanguageContext';
import { admin, ApiError } from '@/lib/adminClient';
import { STAFF_WORDS, type StaffWords } from '@/lib/staff/words';
import type { AdminActions } from '@/server/admin/actions';
import type { Role } from '@/server/admin/auth';
import { Door, type Session } from './Door';

const DRAWN = { signups: 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01', classes: 'M12 6.5C10 5 7 4.6 4 5v13c3-.4 6 0 8 1.5 2-1.5 5-1.9 8-1.5V5c-3-.4-6 0-8 1.5zM12 6.5v13', meetings: 'M4 5h16v11H10l-4 4v-4H4z', families: 'M9 11a3.2 3.2 0 1 0 0-6.4A3.2 3.2 0 0 0 9 11M3 19c.5-3.4 2.8-5 6-5s5.5 1.6 6 5M16 5.2a3 3 0 0 1 0 5.6M17.5 14.4c2 .7 3.2 2.2 3.5 4.6', more: 'M5 7h14M5 12h14M5 17h14' };
export const Drawn = ({ name }: { name: keyof typeof DRAWN }) => <svg className="fam-icon" viewBox="0 0 24 24" aria-hidden><path d={DRAWN[name]} /></svg>;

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

const PLACES = [['today', '/'], ['signups', '/sign-ups'], ['classes', '/classes'], ['meetings', '/meetings'], ['families', '/families']] as const;
const FOR: Record<Role, readonly string[]> = { owner: ['today', 'signups', 'classes', 'meetings', 'families'], office: ['today', 'signups', 'classes', 'meetings', 'families'], teacher: ['today', 'classes'] };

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
      <div className="fam staff"><Frame>{trouble ? <div className="staff-page fam-trouble"><h1>{t.trouble}</h1><p>{t.troubleText}</p><button type="button" className="btn btn-ink mt-6" onClick={() => setTrouble(false)}>{t.retry}</button></div> : children}</Frame>
        <div role="status" className="fam-toast" data-on={toast ? '' : undefined}><span>{toast?.text}</span>{toast?.undo && <button type="button" onClick={() => void undo()}>{t.undo}</button>}</div>
      </div>
    </StaffContext>
  );
}

function Frame({ children }: { children: ReactNode }) {
  const { me, office, t } = useStaff(), path = usePathname().replace(/\/$/, '') || '/';
  const fresh = useRead('overview')?.counts?.newRegistrations ?? 0;
  const part = path === '/' ? 'today' : path.startsWith('/more') ? 'more' : PLACES.find(([, href]) => href !== '/' && path.startsWith(href))?.[0];
  const links = PLACES.filter(([p]) => FOR[me.role].includes(p)).map(([p, href]) => (
    <Link key={p} href={href} aria-current={p === part ? 'page' : undefined}><span>{p === 'today' ? <FamilyIcon name="home" /> : <Drawn name={p} />}{p === 'signups' && office && fresh > 0 && <i>{fresh}</i>}</span>{t[p]}</Link>
  ));
  const logo = <Link href="/" className="staff-logo"><LivingLogo className="h-10 w-auto" /><span className="max-w-[6rem]">Avenir Souriant</span></Link>;
  const more = <Link href="/more" aria-current={part === 'more' ? 'page' : undefined}><span><Drawn name="more" /></span>{t.more}</Link>;
  return (
    <>
      <nav aria-label={t.menu} className="staff-rail">{logo}{links}<div className="staff-rail-end">{more}<small><bdi>{me.name}</bdi></small></div></nav>
      <header className="staff-top">{logo}{more}</header>
      {/* a list and the line opened from it are one place: only its right side changes */}
      <main><ViewTransition key={path.startsWith('/sign-ups') ? 'sign-ups' : path} default="none" enter="fam-in-view" exit="fam-out-view"><div>{children}</div></ViewTransition></main>
      <nav aria-label={t.menu} className="fam-bar">{links}</nav>
    </>
  );
}
