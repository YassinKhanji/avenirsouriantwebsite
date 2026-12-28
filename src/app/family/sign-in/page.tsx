'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { Dawn } from '@/components/family/Dawn';
import { LivingLogo } from '@/components/LivingLogo';
import { GoogleMark } from '@/components/family/drawings';
import { useLanguage } from '@/contexts/LanguageContext';
import { familyApi } from '@/lib/family/api';
import { FamilyError } from '@/lib/family/types';
import { FAMILY_WORDS } from '@/lib/family/words';
import { digits } from '@/lib/typed';
import { PRIVACY_LINK } from '@/lib/translations/privacyPage';
import { TERMS_PAGE } from '@/lib/translations/termsPage';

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

  const explain = (e: unknown) => setNote({ text: code(e) === 'wrong_code' ? d.wrong : code(e) === 'code_over' ? d.over : code(e) === 'too_many' ? d.tooMany : code(e).startsWith('invalid') ? d.needEmail : t.errors[code(e)] ?? t.failedText });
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
      <header className="fam-top"><Link href="/" className="fam-brand"><LivingLogo /><span className="sr-only">Avenir Souriant</span></Link><LanguageSwitcher /></header>
      <main className="flex-1">
        <div className="fam-page fam-ask">
          <Dawn day={sent ? 0.5 : 0} />
          {!sent ? <form noValidate onSubmit={(e: FormEvent) => { e.preventDefault(); void ask(); }}>
            <h1>{d.title}</h1><p className="mt-2">{d.text}</p>
            <label htmlFor="email">{d.email}</label><input id="email" className="fam-field" type="email" dir="ltr" autoComplete="email" inputMode="email" autoCapitalize="none" spellCheck={false} aria-describedby={says ? 'says' : undefined} value={email} onChange={(e) => setEmail(e.target.value)} />{message}
            <button className="btn btn-ink mt-5 w-full" disabled={busy}>{d.go}</button>
            {GOOGLE && <>
            <p className="fam-or">{d.or}</p>
            <a href="/api/family/google/" className="btn fam-soft w-full gap-3"><GoogleMark />{d.google}</a>
            </>}
            <p className="mt-5 text-center"><small>{d.noPassword}</small></p>
            <p className="mt-1 text-center"><Link href="/privacy/" className="fam-link">{PRIVACY_LINK[language]}</Link>{' · '}<Link href="/terms/" className="fam-link">{TERMS_PAGE[language].title}</Link></p>
          </form> : <form noValidate onSubmit={(e) => { e.preventDefault(); void enter(numbers); }}>
            <h1>{d.codeTitle}</h1><p className="mt-2">{d.codeText(email.trim())}</p>
            <label htmlFor="code">{d.code}</label><input ref={box} id="code" className="fam-field fam-code" dir="ltr" inputMode="numeric" autoComplete="one-time-code" maxLength={7} aria-describedby={says ? 'says' : undefined} value={numbers} onChange={(e) => { const n = digits(e.target.value).slice(0, 6); setNumbers(n); setNote(null); if (n.length === 6) void enter(n); }} />{message}
            <button className="btn btn-ink mt-5 w-full" disabled={busy}>{d.enter}</button>
            <div className="mt-4 flex flex-wrap justify-between gap-x-6"><button type="button" className="fam-link" disabled={busy} onClick={() => void ask(true)}>{d.again}</button><button type="button" className="fam-link" onClick={() => { setSent(false); setNote(null); }}>{d.other}</button></div>
          </form>}
        </div>
      </main>
    </div>
  );
}
