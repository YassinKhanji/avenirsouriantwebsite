'use client';

import { useEffect, useState } from 'react';
import { LivingLogo } from '@/components/LivingLogo';
import { passkey } from '@/lib/adminClient';
import type { StaffWords } from '@/lib/staff/words';
import type { Role } from '@/server/admin/auth';

export interface Session { name: string; email: string; role: Role; passkeys: number; signedIn: boolean }

/** The second step at the entrance: a fingerprint, a face or the device's code. The first one is Cloudflare's, before this page. */
export function Door({ t, open }: { t: StaffWords; open: (s: Session) => void }) {
  const [who, setWho] = useState<Session | 'stranger' | 'trouble' | null>(null);
  const [wrong, setWrong] = useState('');
  const [busy, setBusy] = useState(false);
  const [tries, setTries] = useState(0);
  useEffect(() => {
    let here = true;
    fetch('/api/admin/session/', { cache: 'no-store' }).then(async (r) => {
      const s = r.ok ? ((await r.json()) as Session) : null;
      if (!here) return;
      if (s?.signedIn) open(s); else setWho(s ?? (r.status === 403 ? 'stranger' : 'trouble'));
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
          : who === 'stranger' ? <><h1>{t.notStaff}</h1><p>{t.notStaffText}</p></>
          : who === 'trouble' ? <><h1>{t.trouble}</h1><p>{t.troubleText}</p><button type="button" className="btn btn-ink" onClick={() => { setWho(null); setTries(tries + 1); }}>{t.retry}</button></>
          : <><h1>{t.hello}, <bdi>{who.name.split(' ')[0]}</bdi></h1><p>{who.passkeys ? t.keyUse : t.keyMake}</p><button type="button" className="btn btn-ink" disabled={busy} onClick={() => void enter(who)}>{who.passkeys ? t.keyUseDo : t.keyMakeDo}</button>{wrong && <p role="alert" className="field-error">{wrong}</p>}</>}
      </main>
    </div>
  );
}
export const deviceName = () => (/iPhone/.test(navigator.userAgent) ? 'iPhone' : /iPad/.test(navigator.userAgent) ? 'iPad' : /Android/.test(navigator.userAgent) ? 'Android' : /Mac/.test(navigator.userAgent) ? 'Mac' : /Windows/.test(navigator.userAgent) ? 'Windows' : 'Computer');
