'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { Icon, Picture, Sun } from '@/components/family/drawings';
import { useFamily } from '@/components/family/FamilyArea';
import { LearnerForm, type Learner } from '@/components/family/LearnerForm';
import { Panel } from '@/components/family/Panel';
import { familyApi } from '@/lib/family/api';
import { courseName, coursePrice, courseWhen } from '@/lib/family/courses';
import type { Course } from '@/lib/family/types';
import { firstName } from '@/lib/family/view';
import { clock, own, plainDay, shortDay, weekdays } from '@/lib/family/words';

export default function ChildPage() {
  const { id } = useParams<{ id: string }>();
  const { data, reload, say, failed, t, lang } = useFamily();
  const [leaving, setLeaving] = useState<Course | null>(null);
  const [sure, setSure] = useState(false);
  const [edit, setEdit] = useState<Learner | null>(null);
  const [busy, setBusy] = useState(false);
  const child = data.children.find((c) => c.id === id);
  if (!child) return <div className="fam-page"><Link href="/family" className="fam-back"><Icon name="back" />{t.back}</Link><p className="fam-empty">{t.errors.not_found}</p></div>;
  const comma = lang === 'ar' ? '، ' : ', ';
  const [note, ...older] = child.notes, courses = child.courses.filter((r) => r.status !== 'withdrawn'), placed = courses.some((c) => c.status === 'placed');
  const leave = () => familyApi.withdraw(leaving!.id).then(reload).then(() => say(t.left), failed).finally(() => setSure(false));
  const save = async () => {
    setBusy(true);
    try { await familyApi.saveLearner({ me: edit!.me!, name: edit!.name.trim(), born: edit!.born, gender: edit!.gender! }, child.id); await reload(); setEdit(null); say(t.saved); } catch (x) { failed(x); } finally { setBusy(false); }
  };
  if (edit) return <div className="fam-page fam-ask"><h1><bdi>{child.name}</bdi></h1><LearnerForm value={edit} change={setEdit} done={() => void save()} action={t.save} busy={busy}><button type="button" className="btn fam-soft mt-2 w-full" onClick={() => setEdit(null)}>{t.form.cancel}</button></LearnerForm></div>;
  const last = child.attendance.slice(-8), up = (m: string) => m === 'present' || m === 'late';
  return (
    <div className="fam-page">
      <Link href="/family" className="fam-back"><Icon name="back" />{t.back}</Link>
      <div className="fam-head"><div className="flex items-center gap-4"><Picture of={child.picture} large /><div className="min-w-0"><h1><bdi>{child.name}</bdi></h1>{child.age !== null && <small>{t.age(child.age)}</small>}</div></div>{!placed && <button type="button" className="btn fam-soft" onClick={() => setEdit({ id: child.id, me: child.me, name: child.name, born: child.born ?? '', gender: child.gender })}><Icon name="pen" />{t.edit}</button>}</div>
      <div className="fam-grid">
        {(placed || note || last.length > 0) && <div>
          <section className="fam-card">
            <header><h2>{t.teacherSays}</h2></header>
            {note ? <><p className="fam-quote" dir="auto">{note.text}</p><small className="mt-2 block">{own(note.teacher)}{comma}{plainDay(lang, note.day)}</small></> : <p className="fam-empty">{t.noNotes}</p>}
            {older.length > 0 && <details className="mt-1"><summary className="fam-link">{t.older}</summary>{older.map((n) => <div key={n.id} className="mt-3 border-t border-line pt-3"><p dir="auto">{n.text}</p><small>{own(n.teacher)}{comma}{plainDay(lang, n.day)}</small></div>)}</details>}
          </section>
          <section className="fam-card">
            <header><h2>{t.attendance}</h2>{last.length > 0 && <strong className="text-ink">{t.attended(last.filter((a) => up(a.mark)).length, last.length)}</strong>}</header>
            {last.length ? <ul className="fam-suns">{last.map((a, i) => <li key={i} data-away={up(a.mark) ? undefined : ''}><Sun up={up(a.mark)} /><b>{t.here[a.mark]}</b>{shortDay(lang, a.day)}</li>)}</ul> : <p className="fam-empty">{t.noAttendance}</p>}
          </section>
        </div>}
        <div>
          {courses.map((r) => <section key={r.id} className="fam-card">
            <header><h2>{courseName(r.courseId, lang, r.title)}</h2><em className="fam-tag" data-is={r.status}>{t.status[r.status]}</em></header>
            {t.statusText[r.status] && <p className="mt-1">{t.statusText[r.status]}</p>}
            <dl className="fam-facts">
              <dt>{t.days}</dt><dd>{r.klass?.days.length ? weekdays(lang, r.klass.days, t) : courseWhen(r.courseId, lang, child.gender)}</dd>
              {r.klass?.hours && <><dt>{t.hours}</dt><dd>{t.from(clock(lang, `2027-01-01T${r.klass.hours[0]}`), clock(lang, `2027-01-01T${r.klass.hours[1]}`))}</dd></>}
              {r.klass?.room && <><dt>{t.room}</dt><dd>{r.klass.room}</dd></>}
              {r.klass?.teacher && <><dt>{t.teacher}</dt><dd><bdi>{r.klass.teacher}</bdi></dd></>}
              {coursePrice(r.courseId, lang) && <><dt>{t.price}</dt><dd>{coursePrice(r.courseId, lang)}</dd></>}
            </dl>
            {r.canWithdraw ? <button type="button" className="fam-link mt-2" onClick={() => { setLeaving(r); setSure(true); }}>{t.leave}</button> : r.status === 'placed' && <p className="mt-3 border-t border-line pt-3"><small>{t.askLeave}</small><br /><a href="tel:+15145815305" className="fam-link"><Icon name="phone" /><bdi dir="ltr">(514) 581-5305</bdi></a></p>}
          </section>)}
          <Link href="/family/register" className={`btn ${courses.length ? 'bg-(--card) text-ink' : 'btn-ink'}`}><Icon name="plus" />{t.register}</Link>
        </div>
      </div>
      <Panel open={sure} close={() => setSure(false)} title={leaving ? t.leaveAsk(child.me ? t.you : firstName(child.name), courseName(leaving.courseId, lang, leaving.title)) : ''}>
        <p className="mt-2">{t.leaveText}</p>
        <div className="fam-panel-end"><button type="button" className="btn btn-ink" onClick={() => setSure(false)}>{t.keep}</button><button type="button" className="btn fam-soft" onClick={() => void leave()}>{t.leaveYes}</button></div>
      </Panel>
    </div>
  );
}
