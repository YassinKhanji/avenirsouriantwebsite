'use client';

import Link from 'next/link';
import { notFound, useParams } from 'next/navigation';
import { useState } from 'react';
import { Icon, Picture, Sun } from '@/components/family/drawings';
import { useFamily } from '@/components/family/FamilyArea';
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
  const child = data.children.find((c) => c.id === id);
  if (!child) notFound();
  const comma = lang === 'ar' ? '، ' : ', ';
  const [note, ...older] = child.notes, courses = child.courses.filter((r) => r.status !== 'withdrawn'), placed = courses.some((c) => c.status === 'placed');
  const leave = () => familyApi.withdraw(leaving!.id).then(reload).then(() => say(t.left), failed).finally(() => setSure(false));
  return (
    <div className="fam-in fam-page">
      <Link href="/family" className="fam-back"><Icon name="back" />{t.back}</Link>
      <div className="mb-8 flex items-center gap-4"><Picture of={child.picture} large /><div><h1><bdi>{child.name}</bdi></h1>{child.age !== null && <small>{t.age(child.age)}</small>}</div></div>
      <div className="fam-two">
        {(placed || note || child.attendance.length > 0) && <div>
          <section>
            <h2>{t.teacherSays}</h2>
            {note ? <><p className="fam-quote" dir="auto">{note.text}</p><small className="mt-2 block">{own(note.teacher)}{comma}{plainDay(lang, note.day)}</small></> : <p className="fam-empty">{t.noNotes}</p>}
            {older.length > 0 && <details className="mt-3"><summary className="fam-link">{t.older}</summary>{older.map((n) => <div key={n.id} className="mt-4"><p dir="auto">{n.text}</p><small>{own(n.teacher)}{comma}{plainDay(lang, n.day)}</small></div>)}</details>}
          </section>
          <section className="mt-10">
            <h2>{t.attendance}</h2>
            {child.attendance.length ? <ul className="fam-suns">{child.attendance.slice(-8).map((a) => { const up = a.mark === 'present' || a.mark === 'late'; return <li key={a.day} data-away={up ? undefined : ''}><Sun up={up} /><b>{t.here[a.mark]}</b>{shortDay(lang, a.day)}</li>; })}</ul> : <p className="fam-empty">{t.noAttendance}</p>}
          </section>
        </div>}
        <section className="grid gap-9">
          {courses.map((r) => <div key={r.id}>
            <h2>{courseName(r.courseId, lang, r.title)}</h2>
            <p className="mt-2"><em className="fam-tag" data-is={r.status}>{t.status[r.status]}</em></p>
            {t.statusText[r.status] && <p className="mt-2">{t.statusText[r.status]}</p>}
            <dl className="fam-facts">
              <dt>{t.days}</dt><dd>{r.klass?.days.length ? weekdays(lang, r.klass.days, t) : courseWhen(r.courseId, lang, child.gender)}</dd>
              {r.klass?.hours && <><dt>{t.hours}</dt><dd>{t.from(clock(lang, `2027-01-01T${r.klass.hours[0]}`), clock(lang, `2027-01-01T${r.klass.hours[1]}`))}</dd></>}
              {r.klass?.room && <><dt>{t.room}</dt><dd>{r.klass.room}</dd></>}
              {r.klass?.teacher && <><dt>{t.teacher}</dt><dd><bdi>{r.klass.teacher}</bdi></dd></>}
              {coursePrice(r.courseId, lang) && <><dt>{t.price}</dt><dd>{coursePrice(r.courseId, lang)}</dd></>}
            </dl>
            {r.canWithdraw ? <button type="button" className="fam-link mt-3" onClick={() => { setLeaving(r); setSure(true); }}>{t.leave}</button> : r.status === 'placed' && <><p className="mt-4"><small>{t.askLeave}</small></p><a href="tel:+15145815305" className="fam-link"><bdi dir="ltr">(514) 581-5305</bdi></a></>}
          </div>)}
          <div><Link href="/family/register" className={`btn ${courses.length ? 'fam-soft' : 'btn-ink'}`}>{t.register}</Link></div>
        </section>
      </div>
      <Panel open={sure} close={() => setSure(false)} title={leaving ? t.leaveAsk(child.me ? t.you : firstName(child.name), courseName(leaving.courseId, lang, leaving.title)) : ''}>
        <p className="mt-2">{t.leaveText}</p>
        <div className="mt-6 flex flex-wrap gap-3"><button type="button" className="btn btn-ink" onClick={() => setSure(false)}>{t.keep}</button><button type="button" className="btn fam-soft" onClick={() => void leave()}>{t.leaveYes}</button></div>
      </Panel>
    </div>
  );
}
