'use client';

import Link from 'next/link';
import { useState } from 'react';
import { COLOUR, Icon, Picture } from '@/components/family/drawings';
import { useFamily } from '@/components/family/FamilyArea';
import { courseName } from '@/lib/family/courses';
import type { Child } from '@/lib/family/types';
import { firstName, nowHere } from '@/lib/family/view';
import { capital, clock, longDay, money, own, shortDay, weekday } from '@/lib/family/words';

const plus = (day: string, n: number) => new Date(Date.parse(day) + n * 864e5).toISOString().slice(0, 10);

/** The week in one hand: seven days, a dot for each learner's class, and the chosen day underneath. */
export default function FamilyHome() {
  const { data, t, lang, openMeeting } = useFamily();
  const comma = lang === 'ar' ? '، ' : ', ', now = nowHere(), week = Array.from({ length: 7 }, (_, i) => plus(data.today, i));
  const next = data.sessions.filter((s) => !s.cancelled && s.ends > now).sort((a, b) => a.starts.localeCompare(b.starts))[0]?.starts.slice(0, 10);
  const [picked, setPicked] = useState<string | null>(null), day = picked ?? next ?? data.today;
  const child = (id: string) => data.children.find((c) => c.id === id);
  const who = (id: string) => { const c = child(id); return c?.me ? t.you : firstName(c?.name ?? ''); };
  const on = (d: string) => data.sessions.filter((s) => s.starts.startsWith(d)).sort((a, b) => a.starts.localeCompare(b.starts));
  const classes = on(day), live = classes.filter((s) => !s.cancelled);
  const active = (c: Child) => c.courses.filter((r) => r.status !== 'withdrawn');
  const line = (c: Child) => { const a = active(c); return !a.length ? (c.age === null ? '' : t.age(c.age)) : a.length > 1 ? t.courses(a.length) : courseName(a[0].courseId, lang, a[0].title); };
  const tag = (c: Child) => { const r = active(c).find((x) => x.status !== 'placed'); return r && <em className="fam-tag" data-is={r.status}>{t.status[r.status]}</em>; };
  // a class called off in the next week is news too
  const off = data.sessions.filter((s) => s.cancelled && s.starts > now && s.starts.slice(0, 10) <= plus(data.today, 7));
  const news = data.news.flatMap((n) => { const l = ([lang, 'fr', 'en', 'ar'] as const).find((x) => n.texts[x]); return l ? [{ id: n.id, l, ...n.texts[l]! }] : []; });
  const met = data.meeting;
  return (
    <div className="fam-page fam-grid">
      <div>
        <section className="fam-deep">
          <div className="fam-week" role="group" aria-label={t.schedule}>{week.map((d) => <button key={d} type="button" aria-pressed={d === day} aria-label={longDay(lang, d)} onClick={() => setPicked(d)}>
            {weekday(lang, d)}<b>{Number(d.slice(8))}</b><p>{on(d).slice(0, 4).map((s) => <i key={s.id} data-off={s.cancelled || undefined} style={{ '--dot': COLOUR[child(s.childId)?.picture ?? ''] } as React.CSSProperties} />)}</p>
          </button>)}</div>
          <div className="fam-next" aria-live="polite">
            <small>{day === next ? t.next : day === data.today ? t.today : ''}{day === next || day === data.today ? comma : ''}{day === next || day === data.today ? longDay(lang, day) : capital(longDay(lang, day))}</small>
            {live.length ? <h1>{clock(lang, live[0].starts)}</h1> : <><h1 className="fam-sum-word">{!next ? t.noNext : t.nothingOn}</h1>{!next && <p className="mt-2"><small>{t.noNextText}</small></p>}</>}
            {classes.length > 0 && <ul>{classes.map((s) => <li key={s.id}><Picture of={child(s.childId)?.picture ?? 'kite'} /><div><b data-off={s.cancelled || undefined}><bdi>{who(s.childId)}</bdi></b><small>{s.cancelled ? <>{t.cancelled}{s.why && comma}<bdi>{s.why}</bdi></> : [s.room && `${t.room} ${own(s.room)}`, s.teacher && own(s.teacher)].filter(Boolean).join(comma)}</small></div>{!s.cancelled && live.length > 1 && <strong>{clock(lang, s.starts)}</strong>}</li>)}</ul>}
          </div>
        </section>
        <section className="fam-card">
          <header><h2>{t.children}</h2>{data.children.length > 0 && <Link href="/family/register" className="fam-link"><Icon name="plus" />{t.register}</Link>}</header>
          {data.children.length + data.loose.length > 0 ? <ul className="fam-rows">
            {data.children.map((c) => <li key={c.id}><Link href={`/family/children/${c.id}`}><Picture of={c.picture} /><span><b><bdi>{c.me ? t.you : c.name}</bdi></b><small>{line(c)}</small></span>{tag(c)}<Icon name="next" /></Link></li>)}
            {data.loose.map((r) => <li key={r.id}><div><span><b>{courseName(r.courseId, lang, r.title)}</b></span><em className="fam-tag" data-is={r.status}>{t.status[r.status]}</em></div></li>)}
          </ul> : <><p className="fam-empty">{t.noChildren}</p><Link href="/family/register" className="btn btn-ink mt-2 w-full">{t.register}</Link></>}
        </section>
      </div>
      <div>
        <div className="fam-pair">
          <Link href="/family/payments" className="fam-tile"><Icon name="payments" /><small>{data.balance > 0 ? t.toPay : data.balance < 0 ? t.advance : t.payments}</small><strong>{data.balance === 0 ? t.nothing : money(lang, Math.abs(data.balance))}</strong></Link>
          <button type="button" className="fam-tile" onClick={openMeeting}><Icon name="meetings" /><small>{met ? `${t.meetingShort}${comma}${shortDay(lang, met.starts)}` : t.meetingShort}</small><strong>{met ? clock(lang, met.starts) : t.sheetNew}</strong></button>
        </div>
        {off.length + news.length > 0 && <section className="fam-card">
          <header><h2>{t.news}</h2></header>
          {off.map((s) => <div key={s.id} className="fam-news" data-off><Icon name="close" /><p><b>{t.cancelled}{lang === 'fr' ? ' : ' : ': '}<bdi>{who(s.childId)}</bdi>{comma}{longDay(lang, s.starts)}</b><bdi>{s.why}</bdi></p></div>)}
          {news.map((n) => <div key={n.id} className="fam-news"><Icon name="bell" /><p lang={n.l} dir="auto"><b>{n.title}</b>{n.body}</p></div>)}
        </section>}
      </div>
    </div>
  );
}
