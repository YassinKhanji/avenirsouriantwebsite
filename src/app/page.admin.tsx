'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Icon } from '@/components/family/drawings';
import { ask } from '@/components/staff/asked';
import { Bars, comma, fullDay, hour, Waiting } from '@/components/staff/parts';
import { useRead, useStaff } from '@/components/staff/StaffArea';
import { courseName } from '@/lib/family/courses';
import { nowHere, todayHere } from '@/lib/family/view';
import { capital, money, monthName, shortDay, weekday } from '@/lib/family/words';

const FEW = 4;

/** The centre on one page: its figures, who waits for an answer, what comes next. A new centre sees how to begin instead. */
export default function Overview() {
  const { t, lang, office, me } = useStaff(), d = useRead('overview'), today = todayHere(), now = nowHere(), c = comma(lang), router = useRouter();
  const signups = useRead('registrations.list', {}, office), classes = useRead('classes.list');
  const met = useRead('meetings.list', { from: new Date(Date.parse(today) - 14 * 864e5).toISOString().slice(0, 10), to: today }, office);
  const head = <div className="fam-head"><h1>{t.overview}</h1><p>{fullDay(lang, today)}</p></div>;
  if (!d || !classes || (office && (!signups || !met))) return <div className="fam-page">{head}<Waiting /></div>;

  const missing = [...d.sessionsToday.filter((s) => !s.cancelled && s.enrolled > 0 && !s.marked && `${today}T${s.starts}` <= now), ...d.attendanceMissing.filter((s) => !s.marked)];
  const fresh = (signups ?? []).filter((r) => r.status === 'new'), gone = (met ?? []).filter((m) => m.status === 'booked' && `${m.date}T${m.time}` < now), waits = missing.length + fresh.length + gone.length;
  const soon = new Date(Date.parse(today) + 864e5).toISOString().slice(0, 10), day = (x: string) => (x === today ? t.today : x === soon ? t.tomorrow : `${capital(weekday(lang, x, 'long'))} ${shortDay(lang, x)}`);
  const next = [
    ...d.next.filter((s) => `${s.date}T${s.ends}` > now).map((s) => ({ key: s.id, at: s.date + s.starts, to: `/classes/${s.classId}?day=${s.id}`, name: s.title, more: [day(s.date), hour(lang, s.starts), s.room && `${t.room} ${s.room}`] })),
    ...d.meetings.filter((m) => `${m.date}T${m.time}` > now).map((m) => ({ key: m.id, at: m.date + m.time, to: `/meetings?day=${m.date}`, name: m.contactName, more: [t.meetShort, day(m.date), hour(lang, m.time)] })),
  ].sort((a, b) => a.at.localeCompare(b.at));
  const open = classes.filter((k) => k.active), k = d.counts, month = t.inMonth(monthName(lang, today));
  const rest = (n: number, to: string) => n > FEW && <li><Link href={to} className="staff-rest">{t.seeAll}{c}{n}</Link></li>;
  const begin = (what: Parameters<typeof ask>[0], to: string) => { ask(what); router.push(to); };

  return (
    <div className="fam-page">
      {head}
      {k && <dl className="fam-figures">
        <Figure name={t.learners} to="/families" more={t.inClasses(k.classes)}>{k.students}</Figure>
        <Figure name={t.tAttendance} to="/classes" more={k.marked ? month : t.notYet}>{k.marked ? `${Math.round((k.here / k.marked) * 100)}${lang === 'fr' ? "\u00a0" : ""}%` : '–'}</Figure>
        <Figure name={t.received} to="/families" more={month}>{money(lang, (d.received.at(-1)?.cents ?? 0) / 100)}</Figure>
        <Figure name={t.toCollect} to="/families?owes" more={t.fromFamilies(k.owing)}>{money(lang, k.owedCents / 100)}</Figure>
      </dl>}
      {office && !open.length && !waits ? <section className="fam-start">
        <h2>{t.startTitle}</h2>
        <ol>
          <li><div><b>{t.step1}</b><small>{t.step1Text}</small></div><button type="button" className="btn btn-ink" onClick={() => begin('class', '/classes')}>{t.newClass}</button></li>
          {me.role === 'owner' && <li><div><b>{t.step2}</b><small>{t.step2Text}</small></div><button type="button" className="btn fam-soft" onClick={() => begin('invite', '/more/team')}>{t.inviteDo}</button></li>}
          <li><div><b>{t.step3}</b><small>{t.step3Text}</small></div><button type="button" className="btn fam-soft" onClick={() => begin('family', '/families')}>{t.newFamily}</button></li>
        </ol>
      </section> : <div className="fam-grid fam-over">
        <div>
          <section className="fam-card">
            <header><h2>{t.waitsForYou}</h2>{waits > 0 && <i className="fam-count">{waits}</i>}</header>
            {waits ? <ul className="fam-rows">
              {missing.slice(0, FEW).map((s) => <li key={s.id}><Link href={`/classes/${s.classId}?day=${s.id}`}><span><b><bdi>{s.title}</bdi></b><small>{t.toTake}{c}{day(s.date)}</small></span><Icon name="next" /></Link></li>)}{rest(missing.length, '/classes')}
              {fresh.slice(0, FEW).map((r) => <li key={r.id}><Link href={`/sign-ups/${r.id}`}><span><b><bdi>{r.studentName ?? r.contactName}</bdi></b><small>{t.signupShort}{c}{courseName(r.courseId, lang, r.courseTitle)}</small></span><Icon name="next" /></Link></li>)}{rest(fresh.length, '/sign-ups')}
              {gone.length > 0 && <li><Link href="/meetings"><span><b>{t.cameAsk}</b><small><bdi>{gone.slice(0, 3).map((m) => m.contactName).join(c)}</bdi></small></span><Icon name="next" /></Link></li>}
            </ul> : <p className="fam-empty">{t.allDone}</p>}
          </section>
          <section className="fam-card">
            <header><h2>{t.comesNext}</h2></header>
            {next.length ? <ul className="fam-rows">{next.slice(0, 5).map((x) => <li key={x.key}><Link href={x.to}><span><b><bdi>{x.name}</bdi></b><small>{x.more.filter(Boolean).join(c)}</small></span></Link></li>)}</ul> : <p className="fam-empty">{t.nothingNext}</p>}
          </section>
        </div>
        <div>
          {office && <section className="fam-card">
            <header><h2>{t.moneyIn}</h2></header>
            <Bars of={d.received.map((m) => ({ key: m.month, name: capital(monthName(lang, m.month)), short: capital(new Intl.DateTimeFormat(lang === 'ar' ? 'ar' : lang + '-CA', { month: lang === 'ar' ? 'long' : 'short', timeZone: 'UTC' }).format(new Date(m.month + '-15')).replace('.', '')), value: m.cents, says: money(lang, m.cents / 100) }))} label={t.moneyIn} />
          </section>}
          {open.length > 0 && <section className="fam-card">
            <header><h2>{office ? t.placesTaken : t.classes}</h2><Link href="/classes" className="fam-link">{t.seeAll}</Link></header>
            <ul className="fam-rows">{open.slice(0, 5).map((x) => <li key={x.id}><Link href={`/classes/${x.id}`} className="fam-filled"><span><b><bdi>{x.title}</bdi></b><small>{t.places(x.enrolled, x.capacity)}</small></span>{x.capacity && <i className="staff-fill" aria-hidden><i style={{ width: `${Math.min(100, (x.enrolled / x.capacity) * 100)}%` }} /></i>}</Link></li>)}</ul>
          </section>}
        </div>
      </div>}
    </div>
  );
}

const Figure = ({ name, to, more, children }: { name: string; to: string; more: string; children: React.ReactNode }) => <div><dt>{name}</dt><dd><Link href={to}>{children}</Link><small>{more}</small></dd></div>;
