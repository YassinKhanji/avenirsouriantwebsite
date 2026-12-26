'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Icon } from '@/components/family/drawings';
import { FamilyPanel, LearnerPanel, MoneyPanel, PutPanel } from '@/components/staff/FamilyPanels';
import { comma, Face, moment, useAct, usePanel, Waiting } from '@/components/staff/parts';
import { useRead, useStaff } from '@/components/staff/StaffArea';
import { admin } from '@/lib/adminClient';
import { calculateAge } from '@/lib/coursesConfig';
import { courseName } from '@/lib/family/courses';
import { money, plainDay } from '@/lib/family/words';

export default function Family() {
  const { id } = useParams<{ id: string }>(), { t, lang } = useStaff(), f = useRead('families.get', { id }), { busy, act } = useAct(), c = comma(lang);
  const panel = usePanel<{ what: 'edit' | 'add' | 'payment' | 'charge' } | { what: 'learner' | 'put'; id: string }>(), last = panel.last, on = !!panel.now;
  if (!f) return <div className="staff-page"><Waiting /></div>;
  const owed = f.money.balanceCents / 100, one = last && 'id' in last ? f.students.find((s) => s.id === last.id) : undefined, waiting = f.registrations.filter((r) => ['new', 'contacted', 'waitlist'].includes(r.status));
  const way = { cash: t.cash, 'e-transfer': t.transfer, other: t.other };
  return (
    <div className="staff-page">
      <Link href="/families" className="fam-back"><Icon name="back" />{t.families}</Link>
      <div className="staff-title"><h1><bdi>{f.family.name || f.family.email}</bdi></h1><button type="button" className="btn fam-soft" onClick={() => panel.show({ what: 'edit' })}>{t.edit}</button></div>
      <p className="staff-contact">{f.family.phone && <a dir="ltr" href={`tel:${f.family.phone.replace(/[^\d+]/g, '')}`}>{f.family.phone}</a>}<a dir="ltr" href={`mailto:${f.family.email}`}>{f.family.email}</a>{f.family.disabled && <em className="fam-tag" data-is="declined">{t.blocked}</em>}</p>
      <div className="staff-two staff-family">
        <div className="grid gap-10">
          <section>
            <h2>{t.learners}</h2>
            {f.students.length > 0 && <ul className="fam-rows">{f.students.map((s) => { const age = s.dateOfBirth ? calculateAge(s.dateOfBirth) : null, inside = f.classes.filter((k) => k.studentId === s.id); return (
              <li key={s.id}><div><Face id={s.id} /><span><b><bdi>{s.fullName}</bdi></b><small>{[age !== null && t.age(age), inside.length ? inside.map((k) => `\u2068${k.title}\u2069`).join(c) : t.noClass].filter(Boolean).join(c).replace(/^./, (x) => x.toUpperCase())}</small><span className="staff-links"><button type="button" className="staff-more" onClick={() => panel.show({ what: 'put', id: s.id })}>{t.putInClass}</button><button type="button" className="staff-more" onClick={() => panel.show({ what: 'learner', id: s.id })}>{t.edit}</button></span></span></div></li>); })}</ul>}
            <button type="button" className="btn fam-soft mt-4" onClick={() => panel.show({ what: 'add' })}>{t.addLearner}</button>
          </section>
          {waiting.length > 0 && <section><h2>{t.signups}</h2><ul className="fam-rows">{waiting.map((r) => <li key={r.id}><Link href={`/sign-ups/${r.id}`}><span><b>{courseName(r.courseId, lang, r.courseTitle)}</b><small><bdi>{r.studentName ?? r.contactName}</bdi></small></span><em className="fam-tag" data-is={r.status}>{t.tag[r.status]}</em><Icon name="next" /></Link></li>)}</ul></section>}
          {f.notes.length > 0 && <section><h2>{t.notes}</h2><ul className="staff-notes">{f.notes.slice(0, 10).map((n) => <li key={n.id}><b><bdi>{n.studentName}</bdi></b><p dir="auto">{n.body}</p><small><bdi>{n.author}</bdi>{c}{moment(lang, n.createdAt)}{!n.shared && `${c}${t.teamOnly}`}</small></li>)}</ul></section>}
        </div>
        <section>
          <div className="fam-owe">{owed === 0 ? <p className="fam-sum fam-sum-word">{t.paidUp}</p> : <><h2>{owed > 0 ? t.owes : t.advance}</h2><p className="fam-sum">{money(lang, Math.abs(owed))}</p></>}<div className="staff-buttons"><button type="button" className="btn btn-sun" onClick={() => panel.show({ what: 'payment' })}>{t.record}</button><button type="button" className="staff-charge" onClick={() => panel.show({ what: 'charge' })}>{t.charge}</button></div></div>
          <h2 className="mt-9">{t.money}</h2>
          {f.money.lines.length ? <ul className="fam-rows">{f.money.lines.slice(0, 40).map((l) => { const who = f.students.find((s) => s.id === l.studentId)?.fullName.split(' ')[0]; return (
            <li key={l.id}><div className="staff-line"><span><b>{l.kind === 'class' ? <>{t.classKind}{who && <>{c}<bdi>{who}</bdi></>}</> : l.kind === 'payment' ? way[l.method ?? 'other'] : <bdi>{l.description}</bdi>}</b><small>{plainDay(lang, l.date)}{l.kind !== 'class' && <button type="button" className="staff-more" disabled={busy} onClick={() => void act(() => admin('money.void', { id: l.id, voided: true }), t.saved, () => admin('money.void', { id: l.id, voided: false }))}>{t.remove}</button>}</small></span><strong data-in={l.kind === 'payment' || undefined}>{l.kind === 'payment' ? '−' : ''}{money(lang, l.cents / 100)}</strong></div></li>); })}</ul> : <p className="fam-empty">{t.noMoney}</p>}
        </section>
      </div>
      {last?.what === 'edit' && <FamilyPanel key={panel.key} was={f.family} open={on} close={panel.hide} />}
      {last?.what === 'add' && <LearnerPanel key={panel.key} family={id} open={on} close={panel.hide} />}
      {last?.what === 'learner' && one && <LearnerPanel key={panel.key} family={id} was={one} open={on} close={panel.hide} />}
      {last?.what === 'put' && one && <PutPanel key={panel.key} who={one} already={f.classes.filter((k) => k.studentId === one.id).map((k) => k.classId)} open={on} close={panel.hide} />}
      {(last?.what === 'payment' || last?.what === 'charge') && <MoneyPanel key={panel.key} family={id} name={f.family.name} kind={last.what} owed={owed} open={on} close={panel.hide} />}
    </div>
  );
}
