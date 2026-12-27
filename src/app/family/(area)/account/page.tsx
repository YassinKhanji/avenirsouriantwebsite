'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { ThemeSwitch } from '@/components/ThemeSwitch';
import { THEME_WORDS } from '@/lib/theme';
import { Icon } from '@/components/family/drawings';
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
    <div className="fam-page">
      <div className="fam-head"><h1>{t.account}</h1></div>
      <div className="fam-grid">
        <div>
          <section className="fam-card">
            {form ? <form noValidate className="fam-ask" onSubmit={(e) => void save(e)}>
              <label htmlFor="name" className="!mt-0">{t.name}</label><input id="name" className="fam-field" autoComplete="name" maxLength={120} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              <label htmlFor="phone">{t.phone}</label><input id="phone" className="fam-field" type="tel" dir="ltr" autoComplete="tel" maxLength={40} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              <div className="mt-4 grid grid-cols-2 gap-2"><button className="btn btn-ink">{t.save}</button><button type="button" className="btn fam-soft" onClick={() => setForm(null)}>{t.form.cancel}</button></div>
            </form> : <>
              <header><h2><bdi>{person.name}</bdi></h2><button type="button" className="fam-link" onClick={() => setForm({ name: person.name, phone: person.phone })}><Icon name="pen" />{t.edit}</button></header>
              <dl className="fam-facts"><dt>{t.phone}</dt><dd><bdi dir="ltr">{person.phone}</bdi></dd><dt>{t.email}</dt><dd><bdi dir="ltr">{person.email}</bdi></dd></dl>
            </>}
          </section>
          <section className="fam-card">
            <header><h2>{t.language}</h2></header><small>{t.languageText}</small>
            <div className="fam-pick" role="group" aria-label={t.language}>{NAMES.map(([l, n]) => <button key={l} type="button" lang={l} aria-pressed={l === lang} onClick={() => speak(l)}>{n}</button>)}</div>
            <h2 className="mt-5">{THEME_WORDS[lang].label}</h2>
            <ThemeSwitch className="fam-pick" />
          </section>
        </div>
        <div>
          <section className="fam-card">
            <header><h2>{t.centre}</h2></header>
            <ul className="fam-rows">
              <li><a href="tel:+15145815305"><Icon name="phone" /><span><b>{t.call}</b><small><bdi dir="ltr">(514) 581-5305</bdi></small></span></a></li>
              <li><div><Icon name="pin" /><span><b><bdi dir="ltr">1325 Rue Cartier</bdi></b><small>Saint-Laurent</small></span></div></li>
            </ul>
          </section>
          <button type="button" className="btn bg-(--card) text-ink" onClick={() => void familyApi.signOut().then(() => router.replace('/family/sign-in'), failed)}><Icon name="out" />{t.signOut}</button>
        </div>
      </div>
    </div>
  );
}
