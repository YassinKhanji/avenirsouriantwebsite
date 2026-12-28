'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Icon } from '@/components/family/drawings';
import { useAsked } from '@/components/staff/asked';
import { comma, Field, FormPanel, moment, Tick, useAct, usePanel, Waiting } from '@/components/staff/parts';
import { useRead, useStaff } from '@/components/staff/StaffArea';
import { admin } from '@/lib/adminClient';
import type { Role } from '@/server/admin/auth';

interface Person { id: number; email: string; name: string; role: Role; active: boolean; authenticator: boolean }

export default function Team() {
  const { t, lang } = useStaff(), list = useRead('staff.list'), panel = usePanel<{ was?: Person }>(), link = usePanel<object>(), c = comma(lang);
  useAsked('invite', () => link.show({}));
  return (
    <div className="fam-page">
      <Link href="/more" className="fam-back"><Icon name="back" />{t.more}</Link>
      <div className="fam-head"><h1>{t.team}</h1><button type="button" className="btn btn-ink" onClick={() => link.show({})}>{t.inviteLink}</button><button type="button" className="btn fam-soft" onClick={() => panel.show({})}>{t.addPerson}</button></div>
      <div className="staff-column">{!list ? <Waiting /> : <ul className="fam-rows fam-card !py-1">{list.map((p) => <li key={p.id}><button type="button" onClick={() => panel.show({ was: p })}><span><b><bdi>{p.name}</bdi></b><small>{t.role[p.role]}{c}{p.lastSignInAt ? moment(lang, p.lastSignInAt) : t.neverIn}</small></span>{!p.active && <em className="fam-tag" data-is="declined">{t.closedClass}</em>}<Icon name="next" /></button></li>)}</ul>}</div>
      <PersonPanel key={panel.key} was={panel.last?.was} open={!!panel.now} close={panel.hide} />
      <InvitePanel key={`link${link.key}`} open={!!link.now} close={link.hide} />
    </div>
  );
}

function PersonPanel({ was, open, close }: { was?: Person; open: boolean; close: () => void }) {
  const { t, me, say } = useStaff(), { busy, act } = useAct(), [f, setF] = useState({ name: was?.name ?? '', email: was?.email ?? '', role: was?.role ?? ('teacher' as Role), active: was?.active ?? true }), [bad, setBad] = useState(false), myself = was?.email === me.email;
  const run = async () => {
    if (!f.name.trim() || !f.email.includes('@')) { setBad(true); return say(t.missing); }
    if (await act(() => admin('staff.save', was ? { id: was.id, name: f.name.trim(), ...(!myself && { role: f.role, active: f.active }) } : { name: f.name.trim(), email: f.email.trim(), role: f.role }), t.saved)) close();
  };
  return (
    <FormPanel open={open} close={close} title={was ? was.name : t.addPerson} action={t.save} run={() => void run()} busy={busy}>
      <Field label={t.name} dir="auto" value={f.name} bad={bad && !f.name.trim()} onChange={(e) => setF({ ...f, name: e.target.value })} />
      {!was && <Field label={t.email} hint={t.gateToo} type="email" dir="ltr" value={f.email} bad={bad && !f.email.includes('@')} onChange={(e) => setF({ ...f, email: e.target.value })} />}
      {!myself && <ul className="staff-pick">{(['teacher', 'office', 'owner'] as const).map((r) => <li key={r}><button type="button" aria-pressed={r === f.role} onClick={() => setF({ ...f, role: r })}><b>{t.role[r]}</b><small>{t.roleText[r]}</small></button></li>)}</ul>}
      {was && !myself && <><Tick label={t.canOpen} on={f.active} change={(active) => setF({ ...f, active })} />{was.authenticator && <button type="button" className="fam-link staff-red" disabled={busy} onClick={() => void act(() => admin('staff.resetAuthenticator', { id: was.id }), t.keysGone).then((ok) => ok && close())}>{t.lostPhone}</button>}</>}
    </FormPanel>
  );
}

function InvitePanel({ open, close }: { open: boolean; close: () => void }) {
  const { t, lang, say } = useStaff(), { busy, act } = useAct(), working = useRead('staff.invites');
  const [role, setRole] = useState<'teacher' | 'office'>('teacher'), [link, setLink] = useState('');
  const old = working?.find((w) => w.role === role);
  const make = () => act(async () => setLink(`${window.location.origin}/#join=${(await admin('staff.invite', { role })).token}`), t.saved);
  const copy = () => navigator.clipboard.writeText(link).then(() => say(t.copiedIt), () => document.querySelector<HTMLInputElement>('.staff-field input[readonly]')?.focus());
  return (
    <FormPanel open={open} close={close} title={t.inviteLink} action={link ? t.copyIt : old ? t.inviteNew : t.inviteMake} run={() => void (link ? copy() : make())} busy={busy}>
      <p>{t.inviteText}</p>
      {link ? <><Field label={t.role[role]} dir="ltr" readOnly value={link} onFocus={(e) => e.target.select()} /><p>{t.inviteCare}</p></>
        : <><ul className="staff-pick">{(['teacher', 'office'] as const).map((r) => <li key={r}><button type="button" aria-pressed={r === role} onClick={() => setRole(r)}><b>{t.role[r]}</b><small>{t.roleText[r]}</small></button></li>)}</ul>
          {old && <p>{t.inviteWorks} {moment(lang, old.until)}. {t.inviteReplaces}</p>}</>}
      {(link || old) && <button type="button" className="fam-link staff-red" disabled={busy} onClick={() => void act(() => admin('staff.inviteEnd', { role }), t.inviteIsOff).then((ok) => ok && close())}>{t.inviteOff}</button>}
    </FormPanel>
  );
}
