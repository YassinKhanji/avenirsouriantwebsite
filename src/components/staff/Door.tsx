'use client';

import { useEffect, useState, type FormEvent } from 'react';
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
        <LivingLogo className="h-20 w-auto" />
        {who === null ? <p role="status" className="sr-only">{t.loading}</p>
          : who === 'code' ? <CodeStep done={() => { setWho(null); setTries(tries + 1); }} />
          : who === 'stranger' ? <><h1>{t.notStaff}</h1><p>{t.notStaffText}</p></>
          : who === 'trouble' ? <><h1>{t.trouble}</h1><p>{t.troubleText}</p><button type="button" className="btn btn-ink" onClick={() => { setWho(null); setTries(tries + 1); }}>{t.retry}</button></>
          : <><h1>{t.hello}, <bdi>{who.name.split(' ')[0]}</bdi></h1><p>{who.passkeys ? t.keyUse : t.keyMake}</p><button type="button" className="btn btn-ink" disabled={busy} onClick={() => void enter(who)}>{who.passkeys ? t.keyUseDo : t.keyMakeDo}</button>{wrong && <p role="alert" className="field-error">{wrong}</p>}</>}
      </main>
    </div>
  );
}
export const deviceName = () => (/iPhone/.test(navigator.userAgent) ? 'iPhone' : /iPad/.test(navigator.userAgent) ? 'iPad' : /Android/.test(navigator.userAgent) ? 'Android' : /Mac/.test(navigator.userAgent) ? 'Mac' : /Windows/.test(navigator.userAgent) ? 'Windows' : 'Computer');

/** An address, then the six numbers sent to it: the family door's fields and words. */
function CodeStep({ done }: { done: () => void }) {
  const { language } = useLanguage(), d = FAMILY_WORDS[language].door;
  const [email, setEmail] = useState(''), [numbers, setNumbers] = useState('');
  const [sent, setSent] = useState(false), [busy, setBusy] = useState(false), [wrong, setWrong] = useState('');
  const send = async (code?: string) => {
    if (busy) return;
    setBusy(true); setWrong('');
    try { await post('/api/admin/gate/', { email: email.trim(), language, code }); if (code) done(); else { setSent(true); setNumbers(''); } }
    catch (e) { const c = e instanceof ApiError ? e.code : ''; setWrong(c === 'wrong_code' ? d.wrong : c.startsWith('invalid') ? (sent ? d.wrong : d.needEmail) : FAMILY_WORDS[language].failedText); }
    finally { setBusy(false); }
  };
  return (
    <form noValidate className="w-full max-w-sm text-start" onSubmit={(e: FormEvent) => { e.preventDefault(); void send(sent ? numbers : undefined); }}>
      <h1 className="text-center">{sent ? d.codeTitle : 'Avenir Souriant'}</h1>
      {sent && <p className="mt-2 text-center">{d.codeText(email.trim())}</p>}
      <label htmlFor="gate" className="mt-4 block font-medium text-ink">{sent ? d.code : d.email}</label>
      {sent ? <input key="code" id="gate" autoFocus className="fam-field fam-code" dir="ltr" inputMode="numeric" autoComplete="one-time-code" maxLength={7} aria-describedby="gate-says" value={numbers} onChange={(e) => setNumbers(e.target.value.replace(/\D/g, '').slice(0, 6))} />
        : <input key="email" id="gate" className="fam-field" type="email" dir="ltr" autoComplete="email" inputMode="email" autoCapitalize="none" spellCheck={false} aria-describedby="gate-says" value={email} onChange={(e) => setEmail(e.target.value)} />}
      <p id="gate-says" role="alert" className="field-error">{wrong}</p>
      <button className="btn btn-ink mt-5 w-full" disabled={busy}>{sent ? d.enter : d.go}</button>
      {sent && <div className="mt-4 flex flex-wrap justify-between gap-x-6"><button type="button" className="fam-link" disabled={busy} onClick={() => void send()}>{d.again}</button><button type="button" className="fam-link" onClick={() => { setSent(false); setWrong(''); }}>{d.other}</button></div>}
    </form>
  );
}
