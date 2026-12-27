'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { Icon } from '@/components/family/drawings';
import { FamilyPanel, LearnerPanel, MoneyPanel, PutPanel } from '@/components/staff/FamilyPanels';
import { comma, Face, moment, Reach, useAct, usePanel, Waiting } from '@/components/staff/parts';
import { useRead, useStaff } from '@/components/staff/StaffArea';
import { admin } from '@/lib/adminClient';
import { calculateAge } from '@/lib/coursesConfig';
import { courseName } from '@/lib/family/courses';
import { capital, money, monthName, plainDay } from '@/lib/family/words';

export default function Family() {
  const { id } = useParams<{ id: string }>(), { t, lang } = useStaff(), f = useRead('families.get', { id }), { busy, act } = useAct(), c = comma(lang);
  const panel = usePanel<{ what: 'edit' | 'add' | 'payment' | 'charge' } | { what: 'learner' | 'put'; id: string }>(), last = panel.last, on = !!panel.now, [more, setMore] = useState(false);
  if (!f) return <div className="fam-page"><Waiting /></div>;
  const owed = f.money.balanceCents / 100, one = last && 'id' in last ? f.students.find((s) => s.id === last.id) : undefined, waiting = f.registrations.filter((r) => ['new', 'contacted', 'waitlist'].includes(r.status));
  const first = (id: string | null) => f.students.find((s) => s.id === id)?.fullName.split(' ')[0] ?? t.classKind;
  // the classes of one learner in one month are one line, which opens to their days
  const lines = [...Map.groupBy(f.money.lines, (l) => (l.kind === 'class' ? `${l.studentId} ${l.date.slice(0, 7)}` : l.id))].map(([key, all]) => ({ key, all }));
  const way = { cash: t.cash, 'e-transfer': t.transfer, other: t.other, card: t.card };
  return (
    <div className="fam-page">
      <Link href="/families" className="fam-back"><Icon name="back" />{t.families}</Link>
      <div className="fam-head !mb-1"><h1><bdi>{f.family.name || f.family.email}</bdi></h1>{f.family.disabled && <em className="fam-tag" data-is="declined">{t.blocked}</em>}</div>
      <small className="block"><bdi dir="ltr">{f.family.phone}</bdi>{f.family.phone && c}<bdi dir="ltr">{f.family.email}</bdi></small>
      <div className="mb-4"><Reach phone={f.family.phone} email={f.family.email}><button type="button" onClick={() => panel.show({ what: 'edit' })}><Icon name="pen" />{t.edit}</button></Reach></div>
      <div className="fam-grid staff-family">
        <div>
          <section className="fam-card">
            <header><h2>{t.learners}</h2><button type="button" className="fam-link" onClick={() => panel.show({ what: 'add' })}><Icon name="plus" />{t.addLearner}</button></header>
            {f.students.length > 0 && <ul className="fam-rows">{f.students.map((s) => { const age = s.dateOfBirth ? calculateAge(s.dateOfBirth) : null, inside = f.classes.filter((k) => k.studentId === s.id); return (
              <li key={s.id}><div><Face id={s.id} /><span><b><bdi>{s.fullName}</bdi></b><small>{[age !== null && t.age(age), inside.length ? inside.map((k) => `\u2068${k.title}\u2069`).join(c) : t.noClass].filter(Boolean).join(c).replace(/^./, (x) => x.toUpperCase())}</small><span className="staff-links"><button type="button" className="staff-more" onClick={() => panel.show({ what: 'put', id: s.id })}>{t.putInClass}</button><button type="button" className="staff-more" onClick={() => panel.show({ what: 'learner', id: s.id })}>{t.edit}</button></span></span></div></li>); })}</ul>}
          </section>
          {waiting.length > 0 && <section className="fam-card"><header><h2>{t.signups}</h2></header><ul className="fam-rows">{waiting.map((r) => <li key={r.id}><Link href={`/sign-ups/${r.id}`}><span><b>{courseName(r.courseId, lang, r.courseTitle)}</b><small><bdi>{r.studentName ?? r.contactName}</bdi></small></span><em className="fam-tag" data-is={r.status}>{t.tag[r.status]}</em><Icon name="next" /></Link></li>)}</ul></section>}
          {f.notes.length > 0 && <section className="fam-card"><header><h2>{t.notes}</h2></header><ul className="staff-notes">{f.notes.slice(0, 10).map((n) => <li key={n.id}><b><bdi>{n.studentName}</bdi></b><p dir="auto">{n.body}</p><small><bdi>{n.author}</bdi>{c}{moment(lang, n.createdAt)}{!n.shared && `${c}${t.teamOnly}`}</small></li>)}</ul></section>}
        </div>
        <div>
          <section className="fam-deep">{owed === 0 ? <h2 className="fam-sum fam-sum-word">{t.paidUp}</h2> : <><small>{owed > 0 ? t.owes : t.advance}</small><p className="fam-sum">{money(lang, Math.abs(owed))}</p></>}<div className="staff-pay"><button type="button" className="btn btn-sun" onClick={() => panel.show({ what: 'payment' })}>{t.record}</button><button type="button" className="btn" onClick={() => panel.show({ what: 'charge' })}>{t.charge}</button></div></section>
          <section className="fam-card staff-ledger"><header><h2>{t.money}</h2></header>
          {lines.length ? <ul className="fam-rows">{lines.slice(0, more ? undefined : 8).map(({ key, all: [l, ...rest] }) => l.kind === 'class'
            ? <li key={key}><details className="staff-fold"><summary><span><b><bdi>{first(l.studentId)}</bdi></b><small>{capital(monthName(lang, l.date))}{c}{t.classCount(rest.length + 1)}</small></span><strong>{money(lang, [l, ...rest].reduce((n, x) => n + x.cents, 0) / 100)}</strong><Icon name="next" /></summary><ul>{[l, ...rest].map((x) => <li key={x.id}>{plainDay(lang, x.date)}<span>{money(lang, x.cents / 100)}</span></li>)}</ul></details></li>
            : <li key={key}><div className="staff-line"><span><b>{l.kind === 'payment' ? way[l.method ?? 'other'] : <bdi>{l.description === 'refund' ? t.refund : l.description}</bdi>}</b><small>{plainDay(lang, l.date)}</small></span><button type="button" className="staff-more" disabled={busy} onClick={() => void act(() => admin('money.void', { id: l.id, voided: true }), t.saved, () => admin('money.void', { id: l.id, voided: false }))}>{t.remove}</button><strong data-in={l.kind === 'payment' || undefined}>{l.kind === 'payment' ? '−' : ''}{money(lang, l.cents / 100)}</strong></div></li>)}
            {!more && lines.length > 8 && <li><button type="button" className="staff-rest" onClick={() => setMore(true)}>{t.moreDays}{c}{lines.length}</button></li>}</ul> : <p className="fam-empty">{t.noMoney}</p>}
          </section>
        </div>
      </div>
      {last?.what === 'edit' && <FamilyPanel key={panel.key} was={f.family} open={on} close={panel.hide} />}
      {last?.what === 'add' && <LearnerPanel key={panel.key} family={id} open={on} close={panel.hide} />}
      {last?.what === 'learner' && one && <LearnerPanel key={panel.key} family={id} was={one} open={on} close={panel.hide} />}
      {last?.what === 'put' && one && <PutPanel key={panel.key} who={one} already={f.classes.filter((k) => k.studentId === one.id).map((k) => k.classId)} open={on} close={panel.hide} />}
      {(last?.what === 'payment' || last?.what === 'charge') && <MoneyPanel key={panel.key} family={id} name={f.family.name} kind={last.what} owed={owed} open={on} close={panel.hide} />}
    </div>
  );
}
