'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Icon, Sun } from '@/components/family/drawings';
import { Panel } from '@/components/family/Panel';
import { asked } from '@/components/staff/AddPanel';
import { MoneyPanel } from '@/components/staff/FamilyPanels';
import { MessagePanel } from '@/components/staff/MessagePanel';
import { comma, Face, Find, fullDay, hour, moment, usePanel, Waiting } from '@/components/staff/parts';
import { useRead, useStaff } from '@/components/staff/StaffArea';
import { courseName } from '@/lib/family/courses';
import { nowHere, todayHere } from '@/lib/family/view';
import { capital, money, shortDay, weekday } from '@/lib/family/words';

const FEW = 4;

/** What waits for an answer, by name; then the day in order. */
export default function Today() {
  const { t, lang, office } = useStaff(), d = useRead('overview'), today = todayHere(), now = nowHere(), c = comma(lang), router = useRouter();
  const signups = useRead('registrations.list', {}, office), met = useRead('meetings.list', { from: new Date(Date.parse(today) - 14 * 864e5).toISOString().slice(0, 10), to: today }, office), classes = useRead('classes.list', {}, !office);
  const panel = usePanel<{ what: 'message' } | { what: 'who' } | { what: 'pay'; id: string; name: string; owed: number }>(), last = panel.last, on = !!panel.now;
  const head = <div className="fam-head"><h1>{fullDay(lang, today)}</h1></div>;
  if (!d || (office && (!signups || !met))) return <div className="fam-page">{head}<Waiting /></div>;
  const missing = [...d.sessionsToday.filter((s) => !s.cancelled && s.enrolled > 0 && !s.marked && `${today}T${s.starts}` <= now), ...d.attendanceMissing.filter((s) => !s.marked)];
  const fresh = (signups ?? []).filter((r) => r.status === 'new'), gone = (met ?? []).filter((m) => m.status === 'booked' && `${m.date}T${m.time}` < now);
  const later = d.meetings.filter((m) => m.date > today), link = (s: { id: string; classId: string }) => `/classes/${s.classId}?day=${s.id}`;
  const plan = [...d.sessionsToday.map((s) => ({ at: s.starts, s, m: null })), ...d.meetings.filter((m) => m.date === today).map((m) => ({ at: m.time, s: null, m }))].sort((a, b) => a.at.localeCompare(b.at));
  const rest = (n: number, href: string) => n > FEW && <li><Link href={href} className="staff-rest">{t.seeAll}{c}{n}</Link></li>;
  return (
    <div className="fam-page">
      {head}
      {office && <div className="staff-add" role="group" aria-label={t.shortcuts}>
        <button type="button" onClick={() => { asked.add = true; router.push('/sign-ups'); }}><Icon name="signups" />{t.signupShort}</button>
        <button type="button" onClick={() => panel.show({ what: 'who' })}><Icon name="payments" />{t.payShort}</button>
        <button type="button" onClick={() => router.push('/meetings')}><Icon name="schedule" />{t.meetShort}</button>
        <button type="button" onClick={() => panel.show({ what: 'message' })}><Icon name="send" />{t.messageShort}</button>
      </div>}
      <div className="fam-grid">
        <div>
          <section className="fam-card">
            <header><h2>{t.toDo}</h2>{missing.length + fresh.length + gone.length > 0 && <i className="fam-count">{missing.length + fresh.length + gone.length}</i>}</header>
            {missing.length + fresh.length + gone.length ? <ul className="fam-rows">
              {missing.slice(0, FEW).map((s) => <li key={s.id}><Link href={link(s)}><span className="staff-mark" data-is="class"><Icon name="check" /></span><span><b><bdi>{s.title}</bdi></b><small>{t.toTake}{c}{s.date === today ? t.todayShort : `${weekday(lang, s.date)} ${shortDay(lang, s.date)}`}</small></span><Icon name="next" /></Link></li>)}{rest(missing.length, '/classes')}
              {fresh.slice(0, FEW).map((r) => <li key={r.id}><Link href={`/sign-ups/${r.id}`}><Face id={r.studentId ?? r.id} /><span><b><bdi>{r.studentName ?? r.contactName}</bdi></b><small>{t.signupShort}{c}{courseName(r.courseId, lang, r.courseTitle)}</small><small>{moment(lang, r.createdAt)}</small></span><Icon name="next" /></Link></li>)}{rest(fresh.length, '/sign-ups')}
              {gone.length > 0 && <li><Link href="/meetings"><span className="staff-mark"><Icon name="meetings" /></span><span><b>{t.cameAsk}</b><small><bdi>{gone.slice(0, 3).map((m) => m.contactName).join(c)}</bdi></small></span><Icon name="next" /></Link></li>}
            </ul> : <p className="staff-calm"><Sun up />{t.allDone}</p>}
          </section>
          <section className="fam-card">
            <header><h2>{t.today}</h2></header>
            {plan.length ? <ol className="staff-plan">{plan.map(({ at, s, m }) => <li key={(s ?? m)!.id} data-past={(s ? s.ends : at) < now.slice(11) || undefined}><b>{hour(lang, at)}</b>{s
              ? <Link href={link(s)}><span><strong data-off={s.cancelled || undefined}><bdi>{s.title}</bdi></strong><small>{[s.room && `${t.room} ${s.room}`, s.cancelled && s.note].filter(Boolean).join(c)}{s.teacher && <>{s.room && c}<bdi>{s.teacher}</bdi></>}</small></span>{s.cancelled ? <em className="fam-tag" data-is="declined">{t.cancelled}</em> : s.marked > 0 && <em className="fam-tag" data-is="placed"><Icon name="check" /><span className="sr-only">{t.done}</span></em>}</Link>
              : <Link href="/meetings" data-meeting><span><strong><bdi>{m!.contactName}</bdi></strong><small>{t.meetShort}{c}{t.how3[m!.kind === 'in-person' ? 'centre' : m!.virtualOption === 'phone' ? 'phone' : 'video']}</small></span></Link>}</li>)}</ol> : <p className="fam-empty">{t.noClassToday}</p>}
          </section>
        </div>
        <div>
          {d.counts && <div className="fam-pair">
            <Link href="/classes" className="fam-tile"><Icon name="families" /><small>{t.learners}</small><strong>{d.counts.students}</strong></Link>
            <Link href="/families?owes" className="fam-tile"><Icon name="payments" /><small>{t.toCollect}</small><strong>{money(lang, d.counts.owedCents / 100)}</strong></Link>
          </div>}
          {office && <section className="fam-card">
            <header><h2>{t.comingMeetings}</h2><Link href="/meetings" className="fam-link">{t.seeAll}</Link></header>
            {later.length ? <ul className="fam-rows">{later.slice(0, 5).map((m) => <li key={m.id}><Link href={`/meetings?day=${m.date}`}><span><b><bdi>{m.contactName}</bdi></b><small>{capital(weekday(lang, m.date))} {shortDay(lang, m.date)}{c}{hour(lang, m.time)}</small></span><Icon name="next" /></Link></li>)}</ul> : <p className="fam-empty">{t.noMeetings}</p>}
          </section>}
          {!office && !!classes?.length && <section className="fam-card"><header><h2>{t.classes}</h2></header><ul className="fam-rows">{classes.map((k) => <li key={k.id}><Link href={`/classes/${k.id}`}><span><b><bdi>{k.title}</bdi></b><small>{t.places(k.enrolled, k.capacity)}</small></span><Icon name="next" /></Link></li>)}</ul></section>}
        </div>
      </div>
      {last?.what === 'message' && <MessagePanel key={panel.key} open={on} close={panel.hide} />}
      {last?.what === 'who' && <WhoPays key={panel.key} open={on} close={panel.hide} pick={(f) => panel.show({ what: 'pay', ...f })} />}
      {last?.what === 'pay' && <MoneyPanel key={panel.key} family={last.id} name={last.name} kind="payment" owed={last.owed} open={on} close={panel.hide} />}
    </div>
  );
}

/** Those who owe come first; the next panel already holds the amount. */
function WhoPays({ open, close, pick }: { open: boolean; close: () => void; pick: (f: { id: string; name: string; owed: number }) => void }) {
  const { t, lang } = useStaff(), list = useRead('families.list', {}, open), [word, setWord] = useState(''), w = word.trim().toLowerCase();
  const hits = (list ?? []).filter((f) => !w || [f.name, f.email, f.phone, ...f.students].join(' ').toLowerCase().includes(w)).sort((a, b) => b.balanceCents - a.balanceCents).slice(0, 8);
  return (
    <Panel open={open} close={close} title={t.payFrom}>
      <Find label={t.findFamily} value={word} change={setWord} />
      {!list ? <Waiting /> : hits.length ? <ul className="fam-rows mt-1">{hits.map((f) => <li key={f.id}><button type="button" onClick={() => pick({ id: f.id, name: f.name || f.email, owed: f.balanceCents / 100 })}><span><b><bdi>{f.name || f.email}</bdi></b><small><bdi>{f.students.join(', ')}</bdi></small></span>{f.balanceCents > 0 && <strong>{money(lang, f.balanceCents / 100)}</strong>}<Icon name="next" /></button></li>)}</ul> : <p className="fam-empty">{t.nobody}</p>}
    </Panel>
  );
}
