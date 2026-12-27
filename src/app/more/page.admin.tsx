'use client';

import Link from 'next/link';
import { Icon } from '@/components/family/drawings';
import { Pick } from '@/components/staff/parts';
import { ThemeSwitch } from '@/components/ThemeSwitch';
import { THEME_WORDS } from '@/lib/theme';
import { useStaff } from '@/components/staff/StaffArea';
import { useLanguage, type Language } from '@/contexts/LanguageContext';
import { post } from '@/lib/adminClient';

const NAMES: [Language, string][] = [['fr', 'Français'], ['en', 'English'], ['ar', 'العربية']];

export default function More() {
  const { t, me, office, lang, failed, leave } = useStaff(), { setLanguage } = useLanguage();
  const links = [...(office ? [['messages', t.messages, t.messagesText], ['forms', t.forms, t.formsText]] : []), ...(me.role === 'owner' ? [['team', t.team, t.teamText], ['log', t.log, t.logText]] : [])];
  return (
    <div className="fam-page">
      <div className="fam-head"><h1>{t.more}</h1></div>
      <div className="fam-grid">
        {links.length > 0 && <section className="fam-card !py-1"><ul className="fam-rows">{links.map(([p, n, x]) => <li key={p}><Link href={`/more/${p}`}><span className="staff-mark"><Icon name={({ messages: 'send', forms: 'paper', team: 'team', log: 'log' } as const)[p as 'log']} /></span><span><b>{n}</b><small>{x}</small></span><Icon name="next" /></Link></li>)}</ul></section>}
        <div>
          <section className="fam-card">
            <header><h2>{t.account}</h2></header>
            <dl className="fam-facts !mt-1"><dt>{t.name}</dt><dd><bdi>{me.name}</bdi></dd><dt>{t.email}</dt><dd><bdi dir="ltr">{me.email}</bdi></dd></dl>
            <Pick label={t.language} value={lang} change={setLanguage} options={NAMES.map(([l, n]) => [l, <span key={l} lang={l}>{n}</span>])} />
            <div className="staff-field"><b>{THEME_WORDS[lang].label}</b><ThemeSwitch className="fam-pick" /></div>
          </section>
          <button type="button" className="btn bg-(--card) text-ink" onClick={() => void post('/api/admin/sign-out/').then(leave, failed)}><Icon name="out" />{t.signOut}</button>
        </div>
      </div>
    </div>
  );
}
