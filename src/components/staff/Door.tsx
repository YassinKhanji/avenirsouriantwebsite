'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { LivingLogo } from '@/components/LivingLogo';
import { useLanguage } from '@/contexts/LanguageContext';
import { ApiError, passkey, post } from '@/lib/adminClient';
import { FAMILY_WORDS } from '@/lib/family/words';
import type { StaffWords } from '@/lib/staff/words';
import type { Role } from '@/server/admin/auth';

export interface Session { name: string; email: string; role: Role; passkeys: number; signedIn: boolean }

/** The entrance: an emailed code once per device, then a fingerprint, a face or the device's code every time. */
export function Door({ t, open }: { t: StaffWords; open: (s: Session) => void }) {
  const [who, setWho] = useState<Session | 'code' | 'stranger' | 'trouble' | null>(null);
  const [wrong, setWrong] = useState('');
  const [busy, setBusy] = useState(false);
  const [tries, setTries] = useState(0);
  useEffect(() => {
    let here = true;
    fetch('/api/admin/session/', { cache: 'no-store' }).then(async (r) => {
      const s = r.ok ? ((await r.json()) as Session) : null;
      if (!here) return;
      if (s?.signedIn) open(s); else setWho(s ?? (r.status === 401 ? 'code' : r.status === 403 ? 'stranger' : 'trouble'));
    }).catch(() => { if (here) setWho('trouble'); });
    return () => { here = false; };
  }, [open, tries]);
  const enter = async (s: Session) => {
    if (!window.PublicKeyCredential) return setWrong(t.keyNone);
    setBusy(true); setWrong('');
    try { await passkey(s.passkeys ? 'sign-in' : 'register', s.passkeys ? '' : deviceName()); setTries(tries + 1); } catch { setWrong(t.keyFail); } finally { setBusy(false); }
  };
  return (
    <div className="fam staff-door">
      <main>
        <div className="flex items-start justify-between gap-4"><LivingLogo className="h-20 w-auto" /><LanguageSwitcher /></div>
        {who === null ? <p role="status" className="sr-only">{t.loading}</p>
          : who === 'code' ? <CodeStep t={t} done={() => { setWho(null); setTries(tries + 1); }} />
          : who === 'stranger' ? <><h1>{t.notStaff}</h1><p>{t.notStaffText}</p></>
          : who === 'trouble' ? <><h1>{t.trouble}</h1><p>{t.troubleText}</p><button type="button" className="btn btn-ink" onClick={() => { setWho(null); setTries(tries + 1); }}>{t.retry}</button></>
          : <><h1>{t.hello}, <bdi>{who.name.split(' ')[0]}</bdi></h1><p>{who.passkeys ? t.keyUse : t.keyMake}</p><button type="button" className="btn btn-ink" disabled={busy} onClick={() => void enter(who)}>{who.passkeys ? t.keyUseDo : t.keyMakeDo}</button>{wrong && <p role="alert" className="field-error">{wrong}</p>}</>}
      </main>
    </div>
  );
}
export const deviceName = () => (/iPhone/.test(navigator.userAgent) ? 'iPhone' : /iPad/.test(navigator.userAgent) ? 'iPad' : /Android/.test(navigator.userAgent) ? 'Android' : /Mac/.test(navigator.userAgent) ? 'Mac' : /Windows/.test(navigator.userAgent) ? 'Windows' : 'Computer');

/** An address, then the six numbers sent to it. It never says whether an address is on the staff list. */
function CodeStep({ t, done }: { t: StaffWords; done: () => void }) {
  const { language } = useLanguage(), all = FAMILY_WORDS[language], d = all.door;
  const [email, setEmail] = useState(''), [numbers, setNumbers] = useState('');
  const [sent, setSent] = useState(false), [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ text: string; good?: boolean } | null>(null);
  const box = useRef<HTMLInputElement>(null);
  useEffect(() => { if (sent) box.current?.focus(); }, [sent]);
  const send = async (code?: string) => {
    if (busy) return;
    if (code === undefined && !/^\S+@\S+\.\S{2,}$/.test(email.trim())) return setNote({ text: d.needEmail });
    if (code !== undefined && code.length !== 6) return setNote({ text: d.wrong });
    setBusy(true); setNote(null);
    try {
      await post('/api/admin/gate/', { email: email.trim(), language, code });
      if (code) return done();
      setNumbers(''); if (sent) { setNote({ text: d.sentAgain, good: true }); box.current?.focus(); } setSent(true);
    } catch (e) {
      const c = e instanceof ApiError ? e.code : '';
      setNote({ text: c === 'wrong_code' ? d.wrong : c === 'too_many' ? d.tooMany : c.startsWith('invalid') ? (code ? d.wrong : d.needEmail) : all.failedText });
      if (code) { setNumbers(''); box.current?.focus(); }
    } finally { setBusy(false); }
  };
  return (
    <form noValidate className="staff-gate" onSubmit={(e: FormEvent) => { e.preventDefault(); void send(sent ? numbers : undefined); }}>
      <h1>{sent ? d.codeTitle : t.gate}</h1>
      {sent ? <p>{t.gateSent} <bdi className="font-medium text-ink [overflow-wrap:anywhere]">{email.trim()}</bdi></p> : <p>{t.gateText}</p>}
      <label htmlFor="gate">{sent ? d.code : d.email}</label>
      {sent ? <input key="code" ref={box} id="gate" className="fam-field fam-code" dir="ltr" inputMode="numeric" autoComplete="one-time-code" maxLength={7} aria-describedby="gate-says" value={numbers} onChange={(e) => { const n = e.target.value.replace(/\D/g, '').slice(0, 6); setNumbers(n); setNote(null); if (n.length === 6) void send(n); }} />
        : <input key="email" id="gate" className="fam-field" type="email" dir="ltr" autoComplete="email" inputMode="email" autoCapitalize="none" spellCheck={false} aria-describedby="gate-says" value={email} onChange={(e) => { setEmail(e.target.value); setNote(null); }} />}
      <div id="gate-says" role="alert">{note && <p className={note.good ? 'font-medium text-primary' : 'field-error'}>{note.text}</p>}</div>
      <button className="btn btn-ink" disabled={busy}>{sent ? d.enter : d.go}</button>
      {sent && <><div className="mt-4 flex flex-wrap justify-between gap-x-6"><button type="button" className="fam-link" disabled={busy} onClick={() => void send()}>{d.again}</button><button type="button" className="fam-link" onClick={() => { setSent(false); setNote(null); }}>{d.other}</button></div>
        <p className="text-muted">{t.gateNone}</p></>}
    </form>
  );
}
