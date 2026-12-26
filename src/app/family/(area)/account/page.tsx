'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { ThemeSwitch } from '@/components/ThemeSwitch';
import { THEME_WORDS } from '@/lib/theme';
import { useFamily } from '@/components/family/FamilyArea';
import { useLanguage, type Language } from '@/contexts/LanguageContext';
import { familyApi } from '@/lib/family/api';
import { digits, latin } from '@/lib/typed';

const NAMES: [Language, string][] = [['en', 'English'], ['fr', 'Français'], ['ar', 'العربية']];

export default function AccountPage() {
  const { data: { person }, t, lang, reload, say, failed } = useFamily();
  const { setLanguage } = useLanguage(), router = useRouter();
  const [form, setForm] = useState<{ name: string; phone: string } | null>(null);
  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (form!.name.trim().length < 2) return say(t.form.needName);
    if (![10, 11].includes(digits(form!.phone).length)) return say(t.form.needPhone);
    try { await familyApi.savePerson({ name: form!.name.trim(), phone: latin(form!.phone.trim()), language: lang }); await reload(); setForm(null); say(t.saved); } catch (x) { failed(x); }
  };
  const speak = (l: Language) => { setLanguage(l); familyApi.savePerson({ name: person.name, phone: person.phone, language: l }).then(reload).catch(failed); };
  return (
    <div className="fam-in fam-page">
      <h1>{t.account}</h1>
      <div className="max-w-2xl">
        {form ? <form noValidate className="fam-ask" onSubmit={(e) => void save(e)}>
          <label htmlFor="name">{t.name}</label><input id="name" className="fam-field" autoComplete="name" maxLength={120} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <label htmlFor="phone">{t.phone}</label><input id="phone" className="fam-field" type="tel" dir="ltr" autoComplete="tel" maxLength={40} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <div className="mt-5 flex flex-wrap gap-3"><button className="btn btn-ink">{t.save}</button><button type="button" className="btn fam-soft" onClick={() => setForm(null)}>{t.form.cancel}</button></div>
        </form> : <>
          <dl className="fam-facts"><dt>{t.name}</dt><dd><bdi>{person.name}</bdi></dd><dt>{t.phone}</dt><dd><bdi dir="ltr">{person.phone}</bdi></dd><dt>{t.email}</dt><dd><bdi dir="ltr">{person.email}</bdi></dd></dl>
          <button type="button" className="fam-link mt-2" onClick={() => setForm({ name: person.name, phone: person.phone })}>{t.edit}</button>
        </>}
        <h2 className="mt-9">{t.language}</h2><p>{t.languageText}</p>
        <div className="fam-pick" role="group" aria-label={t.language}>{NAMES.map(([l, n]) => <button key={l} type="button" lang={l} aria-pressed={l === lang} onClick={() => speak(l)}>{n}</button>)}</div>
        <h2 className="mt-9">{THEME_WORDS[lang].label}</h2>
        <ThemeSwitch className="fam-pick" />
        <h2 className="mt-9">{t.centre}</h2><p className="mt-1"><bdi dir="ltr">1325 Rue Cartier, Saint-Laurent</bdi></p>
        <div className="mt-5 flex flex-wrap gap-3"><a href="tel:+15145815305" className="btn btn-ink">{t.call}&nbsp;<bdi dir="ltr">(514) 581-5305</bdi></a><button type="button" className="btn fam-soft" onClick={() => void familyApi.signOut().then(() => router.replace('/family/sign-in'), failed)}>{t.signOut}</button></div>
      </div>
    </div>
  );
}
