'use client';

import Link from 'next/link';
import { useState } from 'react';
import { deviceName } from '@/components/staff/Door';
import { Icon } from '@/components/family/drawings';
import { Pick } from '@/components/staff/parts';
import { ThemeSwitch } from '@/components/ThemeSwitch';
import { THEME_WORDS } from '@/lib/theme';
import { useStaff } from '@/components/staff/StaffArea';
import { useLanguage, type Language } from '@/contexts/LanguageContext';
import { passkey, post } from '@/lib/adminClient';

const NAMES: [Language, string][] = [['fr', 'Français'], ['en', 'English'], ['ar', 'العربية']];

export default function More() {
  const { t, me, office, lang, say, failed, leave } = useStaff(), { setLanguage } = useLanguage(), [busy, setBusy] = useState(false);
  const links = [...(office ? [['messages', t.messages, t.messagesText], ['forms', t.forms, t.formsText]] : []), ...(me.role === 'owner' ? [['team', t.team, t.teamText], ['log', t.log, t.logText]] : [])];
  const key = async () => { setBusy(true); try { await passkey('register', deviceName()); say(t.saved); } catch { say(t.keyFail); } finally { setBusy(false); } };
  return (
    <div className="staff-page"><h1>{t.more}</h1><div className="staff-column">
      {links.length > 0 && <ul className="fam-rows">{links.map(([p, n, x]) => <li key={p}><Link href={`/more/${p}`}><span><b>{n}</b><small>{x}</small></span><Icon name="next" /></Link></li>)}</ul>}
      <Pick label={t.language} value={lang} change={setLanguage} options={NAMES.map(([l, n]) => [l, <span key={l} lang={l}>{n}</span>])} />
      <div className="staff-field"><b>{THEME_WORDS[lang].label}</b><ThemeSwitch className="fam-pick" /></div>
      <dl className="fam-facts mt-9"><dt>{t.name}</dt><dd><bdi>{me.name}</bdi></dd><dt>{t.email}</dt><dd><bdi dir="ltr">{me.email}</bdi></dd></dl>
      <div className="staff-buttons"><button type="button" className="btn fam-soft" disabled={busy} onClick={() => void key()}>{t.addKey}</button><button type="button" className="btn fam-soft" onClick={() => void post('/api/admin/sign-out/').then(leave, failed)}>{t.signOut}</button></div>
    </div></div>
  );
}
