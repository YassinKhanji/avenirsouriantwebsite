'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Icon } from '@/components/family/drawings';
import { comma, Face, Field, FormPanel, moment, Tick, useAct, usePanel, Waiting } from '@/components/staff/parts';
import { useRead, useStaff } from '@/components/staff/StaffArea';
import { admin } from '@/lib/adminClient';
import type { Role } from '@/server/admin/auth';

interface Person { id: number; email: string; name: string; role: Role; active: boolean; authenticator: boolean }

export default function Team() {
  const { t, lang } = useStaff(), list = useRead('staff.list'), panel = usePanel<{ was?: Person }>(), c = comma(lang);
  return (
    <div className="staff-page">
      <Link href="/more" className="fam-back"><Icon name="back" />{t.more}</Link>
      <div className="staff-title"><h1>{t.team}</h1><button type="button" className="btn btn-ink" onClick={() => panel.show({})}>{t.addPerson}</button></div>
      <div className="staff-column">{!list ? <Waiting /> : <ul className="fam-rows">{list.map((p) => <li key={p.id}><button type="button" onClick={() => panel.show({ was: p })}><Face id={`staff${p.id}`} /><span><b><bdi>{p.name}</bdi></b><small>{t.role[p.role]}{c}{p.lastSignInAt ? moment(lang, p.lastSignInAt) : t.neverIn}</small></span>{!p.active && <em className="fam-tag" data-is="declined">{t.closedClass}</em>}<Icon name="next" /></button></li>)}</ul>}</div>
      <PersonPanel key={panel.key} was={panel.last?.was} open={!!panel.now} close={panel.hide} />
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
