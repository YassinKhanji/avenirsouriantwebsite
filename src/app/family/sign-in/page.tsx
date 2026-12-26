'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { LivingLogo } from '@/components/LivingLogo';
import { useLanguage } from '@/contexts/LanguageContext';
import { familyApi } from '@/lib/family/api';
import { FamilyError } from '@/lib/family/types';
import { FAMILY_WORDS } from '@/lib/family/words';
import { PRIVACY_LINK } from '@/lib/translations/privacyPage';

/** Shown only once the centre's own Google keys are set (docs/BACKEND.md). */
const GOOGLE = process.env.NEXT_PUBLIC_GOOGLE_SIGNIN === 'on';
const code = (e: unknown) => (e instanceof FamilyError ? e.code : '');

/** The door: the same for a first visit and for the hundredth. An address, then six numbers. No password. */
export default function SignInPage() {
  const { language } = useLanguage();
  const t = FAMILY_WORDS[language], d = t.door, router = useRouter();
  const [email, setEmail] = useState('');
  const [numbers, setNumbers] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ text: string; good?: boolean } | null>(null);
  const box = useRef<HTMLInputElement>(null);
  const [google, setGoogle] = useState<string | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the address is only known in the browser
  useEffect(() => { setGoogle(new URLSearchParams(location.search).get('google')); }, []);
  useEffect(() => { if (sent) box.current?.focus(); }, [sent]);

  const explain = (e: unknown) => setNote({ text: code(e) === 'wrong_code' ? d.wrong : code(e) === 'too_many' ? d.tooMany : code(e).startsWith('invalid') ? d.needEmail : t.errors[code(e)] ?? t.failedText });
  const ask = async (again = false) => {
    if (!/^\S+@\S+\.\S{2,}$/.test(email.trim())) return setNote({ text: d.needEmail });
    setBusy(true); setNote(null); setGoogle(null);
    try { await familyApi.sendCode(email.trim(), language); setNumbers(''); setSent(true); if (again) setNote({ text: d.sentAgain, good: true }); } catch (e) { explain(e); } finally { setBusy(false); }
  };
  const enter = async (six: string) => {
    if (busy) return;
    if (six.length !== 6) return setNote({ text: d.wrong });
    setBusy(true); setNote(null);
    try { await familyApi.signIn(email.trim(), six, language); router.replace('/family'); } catch (e) { explain(e); setNumbers(''); setBusy(false); box.current?.focus(); }
  };
  const says = note?.text ?? (google === 'off' ? d.googleOff : google === 'failed' ? d.googleFailed : null);
  const message = says && <p id="says" role="alert" className={note?.good ? 'mt-3 font-medium text-primary' : 'field-error'}>{says}</p>;
  return (
    <div className="fam fam-door">
      <header className="fam-in flex items-center justify-between gap-4 py-3"><Link href="/" className="flex min-h-11 items-center gap-3 font-semibold leading-tight text-ink"><LivingLogo className="h-10 w-auto" /><span className="max-w-[6rem]">Avenir Souriant</span></Link><LanguageSwitcher /></header>
      <main className="flex-1">
        <div className="fam-in fam-ask">
          {!sent ? <form noValidate onSubmit={(e: FormEvent) => { e.preventDefault(); void ask(); }}>
            <h1>{d.title}</h1><p className="mt-2">{d.text}</p>
            <label htmlFor="email">{d.email}</label><input id="email" className="fam-field" type="email" dir="ltr" autoComplete="email" inputMode="email" autoCapitalize="none" spellCheck={false} aria-describedby={says ? 'says' : undefined} value={email} onChange={(e) => setEmail(e.target.value)} />{message}
            <button className="btn btn-ink mt-5 w-full" disabled={busy}>{d.go}</button>
            {GOOGLE && <>
            <p className="fam-or">{d.or}</p>
            <a href="/api/family/google/" className="btn fam-soft w-full gap-3"><svg aria-hidden viewBox="0 0 48 48" className="size-6"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" /><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" /><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" /><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" /></svg>{d.google}</a>
            </>}
            <p className="mt-5 text-center"><small>{d.noPassword}</small></p>
            <p className="mt-1 text-center"><Link href="/privacy/" className="fam-link">{PRIVACY_LINK[language]}</Link></p>
          </form> : <form noValidate onSubmit={(e) => { e.preventDefault(); void enter(numbers); }}>
            <h1>{d.codeTitle}</h1><p className="mt-2">{d.codeText(email.trim())}</p>
            <label htmlFor="code">{d.code}</label><input ref={box} id="code" className="fam-field fam-code" dir="ltr" inputMode="numeric" autoComplete="one-time-code" maxLength={7} aria-describedby={says ? 'says' : undefined} value={numbers} onChange={(e) => { const n = e.target.value.replace(/\D/g, '').slice(0, 6); setNumbers(n); setNote(null); if (n.length === 6) void enter(n); }} />{message}
            <button className="btn btn-ink mt-5 w-full" disabled={busy}>{d.enter}</button>
            <div className="mt-4 flex flex-wrap justify-between gap-x-6"><button type="button" className="fam-link" disabled={busy} onClick={() => void ask(true)}>{d.again}</button><button type="button" className="fam-link" onClick={() => { setSent(false); setNote(null); }}>{d.other}</button></div>
          </form>}
        </div>
      </main>
    </div>
  );
}
