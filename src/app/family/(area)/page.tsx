'use client';

import Link from 'next/link';
import { Icon, Picture } from '@/components/family/drawings';
import { useFamily } from '@/components/family/FamilyArea';
import { courseName } from '@/lib/family/courses';
import type { Child } from '@/lib/family/types';
import { firstName, nowHere } from '@/lib/family/view';
import { capital, clock, longDay, money, plainDay, weekday } from '@/lib/family/words';

const daysAhead = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 864e5);

export default function FamilyHome() {
  const { data, t, lang, openMeeting } = useFamily();
  const comma = lang === 'ar' ? '، ' : ', ', now = nowHere();
  const next = data.sessions.filter((s) => !s.cancelled && s.starts > now).sort((a, b) => a.starts.localeCompare(b.starts))[0];
  const together = next ? data.sessions.filter((s) => s.starts === next.starts && !s.cancelled) : [];
  const day = next?.starts.slice(0, 10) ?? '', ahead = next ? daysAhead(data.today, day) : 0;
  const who = (id: string) => { const c = data.children.find((x) => x.id === id); return c?.me ? t.you : firstName(c?.name ?? ''); };
  const active = (c: Child) => c.courses.filter((r) => r.status !== 'withdrawn');
  const line = (c: Child) => { const a = active(c); return !a.length ? (c.age === null ? '' : t.age(c.age)) : a.length > 1 ? t.courses(a.length) : courseName(a[0].courseId, lang, a[0].title); };
  const tag = (c: Child) => { const r = active(c).find((x) => x.status !== 'placed') ?? active(c)[0]; return r && <em className="fam-tag" data-is={r.status}>{t.status[r.status]}</em>; };
  // a class called off in the next week is news too
  const off = data.sessions.filter((s) => s.cancelled && s.starts > now && daysAhead(data.today, s.starts.slice(0, 10)) <= 7);
  return (
    <>
      <section className="fam-sun"><div className="fam-in">
        <p>{ahead === 1 ? t.nextTomorrow : t.next}</p>
        <h1>{next ? capital((ahead < 6 ? weekday(lang, day, 'long') : longDay(lang, day)) + comma + clock(lang, next.starts)) : t.noNext}</h1>
        <p>{next ? together.map((s) => (s.room ? t.inRoom(who(s.childId), s.room) : who(s.childId))).join(t.and) : t.noNextText}</p>
      </div></section>
      <div className="fam-in fam-page">
        {off.map((s) => <div key={s.id} className="fam-news"><Icon name="bell" /><p><b>{t.cancelled}{lang === 'fr' ? ' : ' : ': '}{who(s.childId)}{comma}{longDay(lang, s.starts)}</b><bdi>{s.why}</bdi></p></div>)}
        {data.news.map((n) => { const l = ([lang, 'fr', 'en', 'ar'] as const).find((x) => n.texts[x]); return l && <div key={n.id} className="fam-news"><Icon name="bell" /><p lang={l} dir="auto"><b>{n.texts[l]!.title}</b>{n.texts[l]!.body}</p></div>; })}
        <div className="fam-two">
          <section>
            <h2>{t.children}</h2>
            {data.children.length + data.loose.length > 0 ? <ul className="fam-rows">
              {data.children.map((c) => <li key={c.id}><Link href={`/family/children/${c.id}`}><Picture of={c.picture} /><span><b><bdi>{c.me ? t.you : c.name}</bdi></b><small>{line(c)}</small></span>{tag(c)}<Icon name="next" /></Link></li>)}
              {data.loose.map((r) => <li key={r.id}><div><span><b>{courseName(r.courseId, lang, r.title)}</b></span><em className="fam-tag" data-is={r.status}>{t.status[r.status]}</em></div></li>)}
            </ul> : <p className="fam-empty">{t.noChildren}</p>}
            <Link href="/family/register" className={`btn mt-4 ${data.children.length ? 'fam-soft' : 'btn-ink'}`}>{t.register}</Link>
          </section>
          <section>
            <h2>{t.coming}</h2>
            <ul className="fam-rows">
              <li><button type="button" onClick={openMeeting}><span><b>{data.meeting ? t.meeting : t.noMeeting}</b><small>{data.meeting ? `${capital(longDay(lang, data.meeting.starts))}${comma}${clock(lang, data.meeting.starts)}${comma}${t.how3[data.meeting.how]}` : t.pickTime}</small></span><strong>{data.meeting ? t.change : t.choose}</strong></button></li>
              <li><Link href="/family/payments"><span><b>{data.balance > 0 ? t.toPay : data.balance < 0 ? t.advance : t.nothing}</b><small>{data.balance > 0 ? t.payWay : data.balance < 0 ? t.advanceText : data.payments.length ? `${t.paid}${comma}${plainDay(lang, data.payments[0].day)}` : ''}</small></span>{data.balance !== 0 ? <strong>{money(lang, Math.abs(data.balance))}</strong> : <Icon name="next" />}</Link></li>
            </ul>
          </section>
        </div>
      </div>
    </>
  );
}
