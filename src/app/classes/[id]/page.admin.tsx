'use client';

import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { Icon } from '@/components/family/drawings';
import { Panel } from '@/components/family/Panel';
import { ClassPanel } from '@/components/staff/ClassPanel';
import { comma, Days, Face, Field, FormPanel, fullDay, hour, moment, Tabs, Tick, useAct, usePanel, Waiting, Writing } from '@/components/staff/parts';
import { useRead, useStaff } from '@/components/staff/StaffArea';
import { admin } from '@/lib/adminClient';
import { nowHere, todayHere } from '@/lib/family/view';
import { weekday } from '@/lib/family/words';
import type { ClassSession, Mark } from '@/server/admin/actions';

export default function ClassPage() {
  const { id } = useParams<{ id: string }>(), asked = useSearchParams().get('day'), { t, lang, office, me } = useStaff();
  const k = useRead('classes.get', { id }), { busy, act } = useAct(), today = todayHere(), c = comma(lang);
  const [day, setDay] = useState(asked), [changed, setChanged] = useState<Record<string, Mark>>({}), [all, setAll] = useState(false), [tab, setTab] = useState<'marks' | 'days' | 'notes'>('marks');
  const panel = usePanel<{ what: 'edit' | 'days' } | { what: 'cancel'; s: ClassSession } | { what: 'learner'; id: string }>(), close = panel.hide, last = panel.last, on = !!panel.now;
  if (!k) return <div className="fam-page"><Waiting /></div>;
  const past = k.sessions.filter((s) => s.date <= today), next = k.sessions.filter((s) => s.date > today);
  const s = past.find((x) => x.id === day) ?? past.at(-1);
  const saved = new Map(k.attendance.filter((a) => a.sessionId === s?.id).map((a) => [a.studentId, a.mark]));
  // a day before someone joined is not theirs: they are not on its list
  const learners = k.students.filter((x) => x.active && (!s || x.since <= s.date || saved.has(x.id)));
  // on a day already saved, someone without a mark stays unmarked until a person says so
  const mark = (student: string): Mark | null => changed[student] ?? saved.get(student) ?? (saved.size ? null : 'present'), up = (m: Mark | null) => m === 'present' || m === 'late';
  // only what this person says: the marks they changed and, on a day nobody has saved, "here" for the others
  const marks = learners.filter((x) => mark(x.id) !== (saved.get(x.id) ?? null)).map((x) => ({ studentId: x.id, mark: mark(x.id), untouched: !changed[x.id] })), dirty = marks.length > 0;
  const save = () => act(() => admin('attendance.save', { sessionId: s!.id, marks }), t.done).then((ok) => { if (ok) setChanged({}); });
  const back = (x: ClassSession) => act(() => admin('sessions.update', { id: x.id, cancelled: false, note: '' }), t.saved, () => admin('sessions.update', { id: x.id, cancelled: true, note: x.note }));
  const learner = last?.what === 'learner' ? k.students.find((x) => x.id === last.id) : undefined;
  return (
    <div className="fam-page">
      <Link href="/classes" className="fam-back"><Icon name="back" />{t.classes}</Link>
      <div className="fam-head !flex-nowrap"><div><h1><bdi>{k.title}</bdi></h1><p>{[k.room && `${t.room} ${k.room}`, t.places(k.enrolled, k.capacity)].filter(Boolean).join(c)}{k.teacher && <>{c}<bdi>{k.teacher}</bdi></>}</p></div><div className="flex flex-none gap-2 self-start"><a className="fam-round" aria-label={t.sheet} title={t.sheet} href={`/api/admin/paper/?kind=attendance&lang=${lang}&id=${id}`} target="_blank" rel="noopener"><Icon name="print" /></a>{office && <button type="button" className="fam-round" aria-label={t.editClass} title={t.editClass} onClick={() => panel.show({ what: 'edit' })}><Icon name="pen" /></button>}</div></div>
      <Tabs value={tab} change={setTab} options={[['marks', t.tAttendance], ['days', t.tDays], ...(k.notes.length ? [['notes', t.notes] as ['notes', string]] : [])]} />
      <div className="fam-grid" data-tab={tab}>
        <section className="fam-card" data-part="marks">
          {past.length > 0 && <Days label={t.whichDay} value={s?.id} change={(x) => { setDay(x); setChanged({}); }} days={past.slice(-14).reverse().map((x) => ({ key: x.id, day: x.date, todo: !x.cancelled && !x.marked && x.enrolled > 0 }))} />}
          {s && <header className="staff-when"><div><h2>{fullDay(lang, s.date)}</h2><small>{hour(lang, s.starts)}{!s.cancelled && learners.length > 0 && c + t.hereCount(learners.filter((x) => up(mark(x.id))).length, learners.length)}</small></div></header>}
          {!learners.length ? <p className="fam-empty">{t.noLearners}</p> : s?.cancelled ? <><p className="mt-3"><em className="fam-tag" data-is="declined">{t.cancelled}</em> <bdi>{s.note}</bdi></p><button type="button" className="fam-link" disabled={busy} onClick={() => void back(s)}>{t.bringBack}</button></> : <>
            {s && !saved.size && <p className="staff-tip">{t.startHere}</p>}
            <ul className="fam-rows">{learners.map((x) => { const m = mark(x.id); return (
              <li key={x.id}><div><Face id={x.id} /><span><b><bdi>{x.fullName}</bdi></b><button type="button" className="staff-more" onClick={() => panel.show({ what: 'learner', id: x.id })}>{m === 'late' || m === 'excused' ? t[m] : t.options}<span className="sr-only"> {x.fullName}</span></button></span>
                {s && <div className="staff-switch" role="group" aria-label={x.fullName}><button type="button" aria-pressed={up(m)} onClick={() => setChanged({ ...changed, [x.id]: 'present' })}>{t.here}</button><button type="button" aria-pressed={!!m && !up(m)} onClick={() => setChanged({ ...changed, [x.id]: 'absent' })}>{t.away}</button></div>}</div></li>); })}</ul>
            {s && <div className="staff-save"><button type="button" className="btn btn-ink" disabled={busy || !dirty} onClick={() => void save()}>{dirty ? t.saveAttendance : t.done}</button></div>}
            {s?.date === today && !saved.size && <button type="button" className="fam-link" onClick={() => panel.show({ what: 'cancel', s })}><Icon name="close" />{t.cancelToday}</button>}
          </>}
        </section>
        <div>
          <section className="fam-card" data-part="days">
            <header><h2>{t.nextDays}</h2>{office && <button type="button" className="fam-link" onClick={() => panel.show({ what: 'days' })}><Icon name="plus" />{t.addDays}</button>}</header>
            {next.length ? <ul className="fam-rows">{next.slice(0, all ? undefined : 5).map((x) => <li key={x.id}><div><span><b data-off={x.cancelled || undefined}>{fullDay(lang, x.date)}</b><small>{x.cancelled ? <bdi>{x.note}</bdi> : `${hour(lang, x.starts)}${x.room && c + t.room + ' ' + x.room}`}</small></span>{x.cancelled ? <button type="button" className="fam-link" disabled={busy} onClick={() => void back(x)}>{t.bringBack}</button> : <button type="button" className="fam-link" onClick={() => panel.show({ what: 'cancel', s: x })}>{t.cancelClass}</button>}</div></li>)}</ul> : <p className="fam-empty">{t.noDays}</p>}
            {next.length > 5 && !all && <button type="button" className="btn fam-soft my-2" onClick={() => setAll(true)}>{t.moreDays}</button>}
          </section>
          {k.notes.length > 0 && <section className="fam-card" data-part="notes"><header><h2>{t.notes}</h2></header><ul className="staff-notes">{k.notes.slice(0, 12).map((n) => <li key={n.id}><b><bdi>{n.studentName}</bdi></b><p dir="auto">{n.body}</p><small><bdi>{n.author}</bdi>{c}{moment(lang, n.createdAt)}{!n.shared && `${c}${t.teamOnly}`}</small>{(office || n.author === me.name) && <button type="button" className="fam-link" disabled={busy} onClick={() => void act(() => admin('notes.share', { id: n.id, shared: !n.shared }), t.saved, () => admin('notes.share', { id: n.id, shared: n.shared }))}>{n.shared ? t.hide : t.show}</button>}</li>)}</ul></section>}
        </div>
      </div>
      {last?.what === 'edit' && <ClassPanel key={panel.key} was={k} open={on} close={close} />}
      {last?.what === 'days' && <DaysPanel key={panel.key} classId={id} room={k.room} open={on} close={close} />}
      {last?.what === 'cancel' && <CancelPanel key={panel.key} s={last.s} toCome={`${last.s.date}T${last.s.starts}` > nowHere()} open={on} close={close} />}
      {learner && <LearnerPanel key={panel.key} open={on} classId={id} who={learner} mark={s && !s.cancelled ? (mark(learner.id) ?? 'none') : null} set={(m) => { setChanged({ ...changed, [learner.id]: m }); close(); }} close={close} />}
    </div>
  );
}

function CancelPanel({ s, toCome, open, close }: { s: ClassSession; toCome: boolean; open: boolean; close: () => void }) {
  const { t, lang } = useStaff(), { busy, act } = useAct(), [why, setWhy] = useState('');
  const run = async () => { if (await act(() => admin('sessions.update', { id: s.id, cancelled: true, note: why.trim() }), t.classCancelled, () => admin('sessions.update', { id: s.id, cancelled: false, note: '' }))) close(); };
  return <FormPanel open={open} close={close} title={`${t.cancelClass}${lang === 'fr' ? ' : ' : ': '}${fullDay(lang, s.date)}`} action={t.cancelClass} run={() => void run()} busy={busy}><Field label={t.cancelWhy} dir="auto" maxLength={300} value={why} onChange={(e) => setWhy(e.target.value)} />{toCome && <p className="mt-4">{t.mailAll}</p>}</FormPanel>;
}

function DaysPanel({ classId, room, open, close }: { classId: string; room: string; open: boolean; close: () => void }) {
  const { t, lang, say } = useStaff(), { busy, act } = useAct(), [on, setOn] = useState<number[]>([]), [f, setF] = useState({ from: todayHere(), to: '', starts: '17:00', ends: '18:30' }), [bad, setBad] = useState(false);
  const run = async () => {
    if (!on.length || !f.from || !f.to || !f.starts || !f.ends) { setBad(true); return say(on.length ? t.missing : t.errors['invalid:weekdays']); }
    let n = 0;
    if (await act(async () => { n = (await admin('sessions.add', { classId, ...f, weekdays: on, room })).added; }, t.saved)) { say(t.added(n)); close(); }
  };
  return (
    <FormPanel open={open} close={close} title={t.addDays} action={t.addDays} run={() => void run()} busy={busy}>
      <div className="staff-field" role="group" aria-label={t.onDays}><b>{t.onDays}</b><div className="staff-week">{[1, 2, 3, 4, 5, 6, 0].map((d) => <button key={d} type="button" aria-pressed={on.includes(d)} onClick={() => setOn(on.includes(d) ? on.filter((x) => x !== d) : [...on, d])}>{weekday(lang, `2027-08-0${d + 1}`)}</button>)}</div></div>
      <div className="staff-pair"><Field label={t.firstDay} type="date" bad={bad && !f.from} value={f.from} onChange={(e) => setF({ ...f, from: e.target.value })} /><Field label={t.lastDay} type="date" bad={bad && !f.to} value={f.to} onChange={(e) => setF({ ...f, to: e.target.value })} /></div>
      <div className="staff-pair"><Field label={t.starts} type="time" value={f.starts} onChange={(e) => setF({ ...f, starts: e.target.value })} /><Field label={t.ends} type="time" value={f.ends} onChange={(e) => setF({ ...f, ends: e.target.value })} /></div>
    </FormPanel>
  );
}

function LearnerPanel({ open, classId, who, mark, set, close }: { open: boolean; classId: string; who: { id: string; fullName: string; since: string }; mark: Mark | 'none' | null; set: (m: Mark) => void; close: () => void }) {
  const { t, office, say } = useStaff(), { busy, act } = useAct(), [body, setBody] = useState(''), [shared, setShared] = useState(true), [bad, setBad] = useState(false);
  const write = async () => { if (!body.trim()) { setBad(true); return say(t.missing); } let id = ''; if (await act(async () => { id = (await admin('notes.add', { classId, studentId: who.id, body: body.trim(), shared })).id; }, t.saved, shared ? () => admin('notes.share', { id, shared: false }) : undefined)) close(); };
  return (
    <Panel open={open} close={close} title={who.fullName}>
      {mark && <div className="fam-pick" data-of="4">{(['present', 'late', 'absent', 'excused'] as const).map((m) => <button key={m} type="button" aria-pressed={m === mark} onClick={() => set(m)}>{{ present: t.here, late: t.late, absent: t.away, excused: t.excused }[m]}</button>)}</div>}
      <Writing label={t.writeNote} bad={bad && !body.trim()} value={body} change={setBody} />
      <Tick label={t.familySees} on={shared} change={setShared} />
      {office && <button type="button" className="fam-link staff-red" disabled={busy} onClick={() => void act(() => admin('enrolments.set', { classId, studentId: who.id, active: false }), t.removed, () => admin('enrolments.set', { classId, studentId: who.id, active: true, since: who.since })).then((ok) => ok && close())}>{t.removeFrom}</button>}
      <div className="fam-panel-end"><button type="button" className="btn btn-ink" disabled={busy} onClick={() => void write()}>{t.save}</button></div>
    </Panel>
  );
}
