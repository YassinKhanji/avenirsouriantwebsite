'use client';

import Link from 'next/link';
import { Icon } from '@/components/family/drawings';
import { useFamily } from '@/components/family/FamilyArea';
import { courseName } from '@/lib/family/courses';
import type { Child } from '@/lib/family/types';
import { firstName, nowHere } from '@/lib/family/view';
import { capital, clock, longDay, money, monthName, own, shortDay, weekday } from '@/lib/family/words';

const plus = (day: string, n: number) => new Date(Date.parse(day) + n * 864e5).toISOString().slice(0, 10);
const up = (mark: string) => mark === 'present' || mark === 'late';

/** A family on one page: the next class, each learner, what is owed, and the days ahead. */
export default function FamilyOverview() {
  const { data, t, lang, openMeeting } = useFamily();
  const comma = lang === 'ar' ? '، ' : ', ', now = nowHere(), met = data.meeting, end = plus(data.today, 7);
  const child = (id: string) => data.children.find((c) => c.id === id);
  const who = (id: string) => { const c = child(id); return c?.me ? t.you : firstName(c?.name ?? ''); };
  const ahead = data.sessions.filter((s) => s.ends > now).sort((a, b) => a.starts.localeCompare(b.starts));
  const next = ahead.find((s) => !s.cancelled), together = next ? ahead.filter((s) => !s.cancelled && s.starts === next.starts) : [];
  const near = (day: string) => (day === data.today ? t.today : day === plus(data.today, 1) ? t.tomorrow : longDay(lang, day));
  const soon = (day: string) => (day.slice(0, 10) === data.today ? t.today : day.slice(0, 10) === plus(data.today, 1) ? capital(t.tomorrow) : `${capital(weekday(lang, day, 'long'))} ${shortDay(lang, day)}`);
  const week = [
    ...ahead.filter((s) => s.starts.slice(0, 10) <= end).map((s) => ({ key: s.id, at: s.starts, name: who(s.childId), more: s.cancelled ? [soon(s.starts), t.cancelled, s.why] : [soon(s.starts), clock(lang, s.starts), s.room && `${t.room} ${own(s.room)}`], off: s.cancelled })),
    ...(met ? [{ key: met.id, at: met.starts, name: t.meetingShort, more: [soon(met.starts), clock(lang, met.starts), t.how3[met.how]], off: false }] : []),
  ].sort((a, b) => a.at.localeCompare(b.at));
  const about = (c: Child) => {
    const open = c.courses.filter((r) => r.status !== 'withdrawn'), waiting = open.find((r) => r.status !== 'placed');
    return c.attendance.length ? `${t.attendance}${comma}${t.attended(c.attendance.filter((a) => up(a.mark)).length, c.attendance.length)}` : waiting ? (waiting.status === 'received' ? t.waits : `${courseName(waiting.courseId, lang, waiting.title)}${comma}${t.status[waiting.status]}`) : open[0] ? courseName(open[0].courseId, lang, open[0].title) : c.age === null ? '' : t.age(c.age);
  };
  const news = data.news.flatMap((n) => { const l = ([lang, 'fr', 'en', 'ar'] as const).find((x) => n.texts[x]); return l ? [{ id: n.id, l, ...n.texts[l]! }] : []; });
  const latest = data.counted.filter((c) => c.sessions).map((c) => c.month).sort().at(-1), classes = data.counted.filter((c) => c.month === latest).reduce((n, c) => n + c.sessions, 0);
  const nobody = !data.children.length && !data.loose.length;

  return (
    <div className="fam-page fam-grid fam-over">
      <div>
        {next ? <Link href="/family/schedule" className="fam-hero">
          <span>{t.next}{comma}{near(next.starts.slice(0, 10))}</span><h1>{clock(lang, next.starts)}</h1>
          <b>{together.map((s) => who(s.childId)).filter((n, i, a) => a.indexOf(n) === i).map((n) => own(n)).join(comma)}</b>
          <span>{[next.room && `${t.room} ${own(next.room)}`, next.teacher && own(next.teacher)].filter(Boolean).join(comma)}</span>
        </Link> : <section className="fam-hero" data-quiet><h1>{t.noNext}</h1><span>{nobody ? t.door.text : t.noNextText}</span>{nobody && <Link href="/family/register" className="btn btn-ink">{t.register}</Link>}</section>}
        <section className="fam-card">
          <header><h2>{t.children}</h2>{!nobody && <Link href="/family/register" className="fam-link"><Icon name="plus" />{t.register}</Link>}</header>
          {nobody ? <p className="fam-empty">{t.noChildren}</p> : <ul className="fam-rows">
            {data.children.map((c) => <li key={c.id}><Link href={`/family/children/${c.id}`}><span><b><bdi>{c.me ? t.you : c.name}</bdi></b><small>{about(c)}</small></span>{c.attendance.length > 0 && <i className="fam-marks" aria-hidden>{c.attendance.slice(-12).map((a, i) => <i key={i} data-away={up(a.mark) ? undefined : ''} />)}</i>}<Icon name="next" /></Link></li>)}
            {data.loose.map((r) => <li key={r.id}><div><span><b>{courseName(r.courseId, lang, r.title)}</b><small>{r.status === 'received' ? t.waits : t.status[r.status]}</small></span></div></li>)}
          </ul>}
        </section>
      </div>
      <div>
        <Link href="/family/payments" className="fam-owed"><span>{data.balance < 0 ? t.advance : t.toPay}</span><strong>{money(lang, Math.abs(data.balance))}</strong><small>{latest ? `${capital(monthName(lang, latest))}${comma}${t.classCount(classes)}` : t.noCounted}</small></Link>
        <section className="fam-card">
          <header><h2>{t.thisWeek}</h2>{!met && <button type="button" className="fam-link" onClick={openMeeting}><Icon name="plus" />{t.meetingShort}</button>}</header>
          {week.length ? <ul className="fam-rows">{week.map((x) => { const inside = <span><b data-off={x.off || undefined}><bdi>{x.name}</bdi></b><small>{x.more.filter(Boolean).join(comma)}</small></span>; return <li key={x.key}>{x.key === met?.id ? <button type="button" onClick={openMeeting}>{inside}<Icon name="next" /></button> : <div>{inside}</div>}</li>; })}</ul> : <p className="fam-empty">{t.noDays}</p>}
        </section>
        {news.length > 0 && <section className="fam-card"><header><h2>{t.news}</h2></header><ul className="fam-rows">{news.map((n) => <li key={n.id}><div><span lang={n.l} dir="auto"><b>{n.title}</b><small>{n.body}</small></span></div></li>)}</ul></section>}
      </div>
    </div>
  );
}
