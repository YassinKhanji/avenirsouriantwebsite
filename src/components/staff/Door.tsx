'use client';

import Image from 'next/image';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { renderSVG } from 'uqr';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { LivingLogo } from '@/components/LivingLogo';
import { useLanguage } from '@/contexts/LanguageContext';
import { GoogleMark } from '@/components/family/drawings';
import { ApiError, post } from '@/lib/adminClient';
import type { StaffWords } from '@/lib/staff/words';
import type { Entrance } from '@/server/admin/auth';

export type Session = Extract<Entrance, { step: 'in' }>;

/** The entrance: Google or a password, then six numbers from an authenticator app (its picture is shown at the first visit). */
export function Door({ t, open }: { t: StaffWords; open: (s: Session) => void }) {
  const [at, setAt] = useState<Exclude<Entrance, { step: 'in' }> | 'trouble' | null>(null);
  const [tries, setTries] = useState(0);
  // Google's answer, once, from the address: the page is client-only here, so this is safe
  const [refused] = useState(() => (typeof window === 'undefined' ? null : new URLSearchParams(window.location.search).get('google')));
  // an invitation link carries its secret after the #, which no server sees or logs
  const [secret] = useState(() => (typeof window === 'undefined' ? null : new URLSearchParams(window.location.hash.slice(1)).get('join')));
  const [joining, setJoining] = useState<'name' | 'how' | null>(secret ? 'name' : null);
  const again = () => { setAt(null); setTries((n) => n + 1); };
  useEffect(() => {
    let here = true;
    fetch('/api/admin/session/', { cache: 'no-store' }).then(async (r) => {
      const s = r.ok ? ((await r.json()) as Entrance) : null;
      if (!here) return;
      if (s?.step === 'in') open(s); else setAt(s ?? 'trouble');
    }).catch(() => { if (here) setAt('trouble'); });
    return () => { here = false; };
  }, [open, tries]);
  return (
    <div className="fam staff-door">
      <main>
        <div className="flex items-start justify-between gap-4"><LivingLogo className="h-20 w-auto" /><LanguageSwitcher /></div>
        {at === null ? <p role="status" className="sr-only">{t.loading}</p>
          : at === 'trouble' ? <><h1>{t.trouble}</h1><p>{t.troubleText}</p><button type="button" className="btn btn-ink" onClick={again}>{t.retry}</button></>
          : at.step === 'google' && joining === 'name' ? <Join t={t} secret={secret!} done={() => { window.history.replaceState(null, '', '/'); setJoining('how'); }} />
          : at.step === 'google' ? <>
            <h1>{joining ? t.joinTitle : refused === 'not_staff' ? t.notStaff : t.gate}</h1><p>{joining ? t.joinHow : refused === 'not_staff' ? t.notStaffText : t.gateText}</p>
            {refused === 'failed' && <p role="alert" className="field-error">{t.googleFail}</p>}
            {/* a real page change: the answer sends the browser to Google */}
            <a className="btn fam-soft staff-google" href="/api/admin/google/"><GoogleMark />{refused === 'not_staff' ? t.googleOther : t.googleDo}</a>
            <p className="staff-or">{t.or}</p><WithPassword key={String(joining)} t={t} done={again} joining={!!joining} /></>
          : <Numbers key={at.step} t={t} at={at} done={again} />}
      </main>
    </div>
  );
}

/** Someone opened an invitation link: the role it gives, and their name. */
function Join({ t, secret, done }: { t: StaffWords; secret: string; done: () => void }) {
  const [role, setRole] = useState<'office' | 'teacher' | 'ended' | 'trouble' | null>(null), [name, setName] = useState(''), [wrong, setWrong] = useState(''), [busy, setBusy] = useState(false);
  const failed = (e: unknown) => (e instanceof ApiError && e.code === 'link_ended' ? 'ended' : 'trouble');
  useEffect(() => { post<{ role: 'office' | 'teacher' }>('/api/admin/join/', { token: secret }).then((r) => setRole(r.role), (e) => setRole(failed(e))); }, [secret]);
  if (!role) return <p role="status" className="sr-only">{t.loading}</p>;
  if (role === 'ended' || role === 'trouble') return <><h1>{role === 'ended' ? t.joinEnded : t.trouble}</h1><p>{role === 'ended' ? t.joinEndedText : t.troubleText}</p></>;
  const send = async () => {
    if (busy) return;
    if (!name.trim()) return setWrong(t.missing);
    setBusy(true);
    try { await post('/api/admin/join/', { token: secret, name: name.trim() }); done(); } catch (e) { setRole(failed(e)); }
  };
  return (
    <form noValidate className="staff-gate" onSubmit={(e: FormEvent) => { e.preventDefault(); void send(); }}>
      <h1>{t.joinTitle}</h1>
      <p>{t.joinAs} <b>{t.role[role]}</b></p>
      <label htmlFor="name">{t.yourName}</label>
      <input id="name" className="fam-field" dir="auto" autoComplete="name" maxLength={120} aria-describedby="name-says" value={name} onChange={(e) => { setName(e.target.value); setWrong(''); }} />
      <div id="name-says" role="alert">{wrong && <p className="field-error">{wrong}</p>}</div>
      <button className="btn btn-ink" disabled={busy}>{t.goOn}</button>
    </form>
  );
}

/** An address and its password; or a new password, confirmed by the six numbers emailed to that address. */
function WithPassword({ t, done, joining }: { t: StaffWords; done: () => void; joining: boolean }) {
  const { language } = useLanguage();
  const [step, setStep] = useState<'in' | 'new' | 'mail'>(joining ? 'new' : 'in');
  const [email, setEmail] = useState(''), [password, setPassword] = useState(''), [numbers, setNumbers] = useState('');
  const [wrong, setWrong] = useState(''), [busy, setBusy] = useState(false);
  const go = (to: typeof step) => { setStep(to); setWrong(''); setPassword(''); setNumbers(''); };
  const send = async (code?: string) => {
    if (busy) return;
    if (!/^\S+@\S+\.\S{2,}$/.test(email.trim())) return setWrong(t.needAddress);
    if (step === 'mail' ? (code ?? numbers).length !== 6 : step === 'new' ? password.length < 10 : !password) return setWrong(step === 'mail' ? t.wrongNumbers : step === 'new' ? t.passwordRule : t.wrongPassword);
    setBusy(true); setWrong('');
    try {
      await post('/api/admin/password/', step === 'mail' ? { email: email.trim(), code: code ?? numbers } : { email: email.trim(), password, ...(step === 'new' && { new: true, language }) });
      if (step === 'new') go('mail'); else return done();
    } catch (e) {
      const c = e instanceof ApiError ? e.code : '';
      setWrong(c === 'wrong_password' ? t.wrongPassword : c === 'wrong_code' ? t.wrongNumbers : c === 'short_password' ? t.passwordRule : c === 'invalid:email' ? t.needAddress : t.troubleText); setNumbers('');
    }
    setBusy(false);
  };
  return (
    <form noValidate className="staff-gate" onSubmit={(e: FormEvent) => { e.preventDefault(); void send(); }}>
      {step !== 'in' && <h2>{step === 'new' ? t.makeTitle : t.mailTitle}</h2>}
      {step === 'new' && <p>{joining ? t.joinMakeText : t.makeText}</p>}
      {step === 'mail' ? <><p>{t.mailText} <bdi dir="ltr" className="font-medium text-ink [overflow-wrap:anywhere]">{email.trim()}</bdi></p>
        <label htmlFor="numbers">{t.appNumbers}</label>
        <input id="numbers" className="fam-field fam-code" dir="ltr" inputMode="numeric" autoComplete="one-time-code" maxLength={7} autoFocus aria-describedby="word-says" value={numbers}
          onChange={(e) => { const n = plainDigits(e.target.value); setNumbers(n); setWrong(''); if (n.length === 6) void send(n); }} /></>
        : <><label htmlFor="email">{t.email}</label>
          <input id="email" className="fam-field" type="email" dir="ltr" autoComplete="username" autoCapitalize="none" spellCheck={false} aria-describedby="word-says" value={email} onChange={(e) => { setEmail(e.target.value); setWrong(''); }} />
          <label htmlFor="password">{step === 'new' ? t.newPassword : t.password}</label>
          <input key={step} id="password" className="fam-field" type="password" dir="ltr" autoComplete={step === 'new' ? 'new-password' : 'current-password'} maxLength={200} aria-describedby="word-says" value={password} onChange={(e) => { setPassword(e.target.value); setWrong(''); }} />
          {step === 'new' && <small className="text-muted">{t.passwordRule}</small>}</>}
      <div id="word-says" role="alert">{wrong && <p className="field-error">{wrong}</p>}</div>
      <button className="btn btn-ink" disabled={busy}>{step === 'in' ? t.signIn : step === 'new' ? t.sendNumbers : t.confirmIt}</button>
      <p><button type="button" className="fam-link" onClick={() => go(step === 'in' ? 'new' : step === 'new' ? 'in' : 'new')}>{step === 'in' ? t.makePassword : t.goBack}</button></p>
    </form>
  );
}
const plainDigits = (s: string) => s.replace(/[٠-٩۰-۹]/g, (d) => String(d.charCodeAt(0) & 15)).replace(/\D/g, '').slice(0, 6);

function Numbers({ t, at, done }: { t: StaffWords; at: Extract<Entrance, { step: 'code' | 'setup' }>; done: () => void }) {
  const [numbers, setNumbers] = useState(''), [wrong, setWrong] = useState(''), [busy, setBusy] = useState(false);
  const box = useRef<HTMLInputElement>(null);
  const first = at.step === 'setup';
  useEffect(() => { if (!first) box.current?.focus(); }, [first]);
  const send = async (code: string) => {
    if (busy) return;
    if (code.length !== 6) return setWrong(t.appWrong);
    setBusy(true); setWrong('');
    try { await post('/api/admin/code/', { code }); done(); } catch (e) {
      const c = e instanceof ApiError ? e.code : '';
      if (c === 'signed_out') return done();
      setWrong(c === 'wrong_code' ? t.appWrong : c === 'too_many' ? t.appWait : t.troubleText); setNumbers(''); setBusy(false); box.current?.focus();
    }
  };
  return (
    <form noValidate className="staff-gate" onSubmit={(e: FormEvent) => { e.preventDefault(); void send(numbers); }}>
      <h1>{first ? t.appMake : t.appTitle}</h1>
      {first ? <ol className="staff-steps">
        <li>{t.appGet}</li>
        <li>{t.appScan}
          <Image unoptimized className="staff-qr" width={208} height={208} alt={t.appPicture} src={`data:image/svg+xml,${encodeURIComponent(renderSVG(at.link, { border: 2 }))}`} />
          <a className="fam-link" href={at.link}>{t.appHere}</a>
          <details><summary>{t.appType}</summary><bdi dir="ltr" className="staff-key">{at.key.match(/.{4}/g)!.join(' ')}</bdi></details></li>
        <li>{t.appThen}</li>
      </ol> : <p>{t.appText}</p>}
      <label htmlFor="gate">{t.appNumbers}</label>
      <input ref={box} id="gate" className="fam-field fam-code" dir="ltr" inputMode="numeric" autoComplete="one-time-code" maxLength={7} aria-describedby="gate-says" value={numbers}
        onChange={(e) => {
          const n = plainDigits(e.target.value);
          setNumbers(n); setWrong('');
          if (n.length === 6) void send(n);
        }} />
      <div id="gate-says" role="alert">{wrong && <p className="field-error">{wrong}</p>}</div>
      <button className="btn btn-ink" disabled={busy}>{t.keyUseDo}</button>
      <p className="text-muted"><bdi dir="ltr" className="[overflow-wrap:anywhere]">{at.email}</bdi><br /><a className="fam-link" href="/api/admin/google/">{t.googleOther}</a></p>
      {!first && <p className="text-muted">{t.appLost}</p>}
    </form>
  );
}
