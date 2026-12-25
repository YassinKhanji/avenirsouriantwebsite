'use client';

import Link from 'next/link';
import { Icon } from '@/components/family/drawings';
import { MessagePanel } from '@/components/staff/MessagePanel';
import { comma, fullDay, hour, usePanel, Waiting } from '@/components/staff/parts';
import { useRead, useStaff } from '@/components/staff/StaffArea';
import { nowHere, todayHere } from '@/lib/family/view';

export default function Today() {
  const { t, lang, office } = useStaff(), d = useRead('overview'), writing = usePanel<true>();
  const c = comma(lang), today = todayHere(), now = nowHere();
  if (!d) return <div className="staff-page"><h1>{fullDay(lang, today)}</h1><Waiting /></div>;
  const missing = [...d.sessionsToday.filter((s) => !s.cancelled && s.enrolled > 0 && s.marked < s.enrolled && `${today}T${s.starts}` <= now), ...d.attendanceMissing], first = missing[0];
  const meetings = d.meetings.filter((m) => `${m.date}T${m.time}` > now), soon = meetings[0], fresh = d.counts?.newRegistrations ?? 0;
  const link = (s: { id: string; classId: string }) => `/classes/${s.classId}?day=${s.id}`;
  return (
    <div className="staff-page">
      <h1>{fullDay(lang, today)}</h1>
      <div className="staff-todos">
        {office && <Link href="/sign-ups" data-quiet={!fresh || undefined}><strong>{fresh}</strong><span><b>{t.newSignups}</b><small>{fresh ? t.waitingAnswer : t.allAnswered}</small></span></Link>}
        <Link href={first ? link(first) : '/classes'} data-quiet={!first || undefined}><strong>{missing.length}</strong><span><b>{t.toTake}</b><small>{first ? <><bdi>{first.title}</bdi>{c}{fullDay(lang, first.date)}</> : t.allTaken}</small></span></Link>
        {office && <Link href="/meetings" data-quiet={!soon || undefined}><strong>{meetings.length}</strong><span><b>{t.comingMeetings}</b><small>{soon ? `${fullDay(lang, soon.date)}${c}${hour(lang, soon.time)}` : t.noMeetings}</small></span></Link>}
      </div>
      <section className="staff-column">
        <h2>{t.classesToday}</h2>
        {d.sessionsToday.length ? <ul className="fam-rows">{d.sessionsToday.map((s) => (
          <li key={s.id}><Link href={link(s)}><span><b data-off={s.cancelled || undefined}><bdi>{s.title}</bdi></b><small>{hour(lang, s.starts)}{s.room && `${c}${t.room} ${s.room}`}{s.teacher && <>{c}<bdi>{s.teacher}</bdi></>}</small></span>{s.cancelled ? <em className="fam-tag" data-is="declined">{t.cancelled}</em> : s.enrolled > 0 && s.marked >= s.enrolled && <em className="fam-tag" data-is="placed">{t.done}</em>}<Icon name="next" /></Link></li>
        ))}</ul> : <p className="fam-empty">{t.noClassToday}</p>}
        {office && <button type="button" className="btn fam-soft mt-7" onClick={() => writing.show(true)}>{t.tellFamilies}</button>}
      </section>
      {office && <MessagePanel key={writing.key} open={!!writing.now} close={writing.hide} />}
    </div>
  );
}
