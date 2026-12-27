'use client';

import { useState, type CSSProperties } from 'react';
import { COLOUR, Icon } from '@/components/family/drawings';
import { useFamily } from '@/components/family/FamilyArea';
import { firstName } from '@/lib/family/view';
import { capital, clock, longDay, monthName, own, weekday } from '@/lib/family/words';

const PAGE = 7;
const shift = (month: string, n: number) => new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)) - 1 + n, 15)).toISOString().slice(0, 7);

/** A month with a dot for each class. A tapped day shows alone; tapped again, the coming days are back. */
export default function SchedulePage() {
  const { data, t, lang, openMeeting } = useFamily();
  const [shown, setShown] = useState(PAGE), [only, setOnly] = useState<string | null>(null), [day, setDay] = useState<string | null>(null), [month, setMonth] = useState(data.today.slice(0, 7));
  const comma = lang === 'ar' ? '، ' : ', ', met = data.meeting?.starts.slice(0, 10);
  const learners = data.children.filter((c) => data.sessions.some((s) => s.childId === c.id)), sessions = data.sessions.filter((s) => !only || s.childId === only);
  const all = [...new Set([...sessions.map((s) => s.starts.slice(0, 10)), ...(met ? [met] : [])])].filter((d) => d >= data.today).sort(), days = day ? [day] : all.slice(0, shown);
  const child = (id: string) => data.children.find((x) => x.id === id), who = (id: string) => { const c = child(id); return c?.me ? t.you : own(firstName(c?.name ?? '')); };
  const dot = (id: string) => ({ '--dot': COLOUR[child(id)?.picture ?? ''] }) as CSSProperties;
  const first = new Date(month + '-01T12:00:00Z'), length = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate(), last = (all.at(-1) ?? data.today).slice(0, 7);
  // this month starts at this week: the weeks behind us hold nothing to open
  const today = Number(data.today.slice(8)), begin = month === data.today.slice(0, 7) ? Math.max(1, today - new Date(data.today + 'T12:00:00Z').getUTCDay()) : 1;
  return (
    <div className="fam-page">
      <div className="fam-head"><h1>{t.schedule}</h1></div>
      {learners.length > 1 && <div className="fam-chips">{[null, ...learners].map((c) => <button key={c?.id ?? 'all'} type="button" aria-pressed={only === (c?.id ?? null)} onClick={() => { setOnly(c?.id ?? null); setDay(null); }}>{c ? <><i className="fam-dot" style={dot(c.id)} /><bdi>{c.me ? t.you : firstName(c.name)}</bdi></> : t.all}</button>)}</div>}
      <div className="fam-grid fam-calendar">
        <section className="fam-card fam-month">
          <header><button type="button" className="fam-round" aria-label={t.lastMonth} disabled={month <= data.today.slice(0, 7)} onClick={() => setMonth(shift(month, -1))}><Icon name="back" /></button><h2 aria-live="polite">{capital(monthName(lang, month))} {month.slice(0, 4)}</h2><button type="button" className="fam-round" aria-label={t.nextMonth} disabled={month >= last} onClick={() => setMonth(shift(month, 1))}><Icon name="next" /></button></header>
          <div className="fam-cells">
            {Array.from({ length: 7 }, (_, i) => <small key={i} aria-hidden>{weekday(lang, `2027-08-0${i + 1}`)}</small>)}
            {Array.from({ length: length - begin + 1 }, (_, n) => { const i = begin - 1 + n, d = `${month}-${String(i + 1).padStart(2, '0')}`, on = sessions.filter((s) => s.starts.startsWith(d)), busy = d >= data.today && (on.length > 0 || d === met); return (
              <button key={d} type="button" style={n ? undefined : { gridColumnStart: (first.getUTCDay() + begin - 1) % 7 + 1 }} aria-pressed={d === day} aria-label={longDay(lang, d)} disabled={!busy} data-today={d === data.today || undefined} onClick={() => setDay(d === day ? null : d)}>{i + 1}<p>{busy && on.slice(0, 3).map((s) => <i key={s.id} data-off={s.cancelled || undefined} style={dot(s.childId)} />)}{busy && d === met && <i style={{ '--dot': 'var(--color-ink)' } as CSSProperties} />}</p></button>); })}
          </div>
        </section>
        <section className="fam-card">
          <header><h2>{day ? capital(longDay(lang, day)) : t.comingClasses}</h2>{day && <button type="button" className="fam-link" onClick={() => setDay(null)}>{t.all}</button>}</header>
          {!days.length && <p className="fam-empty">{t.noDays}</p>}
          <ol>{days.map((d) => (
            <li key={d} className="fam-day" data-today={d === data.today || undefined}>
              <p>{weekday(lang, d)}<b>{Number(d.slice(8))}</b></p>
              <div>
                {sessions.filter((s) => s.starts.startsWith(d)).map((s) => <div key={s.id} style={dot(s.childId)}>
                  <b data-off={s.cancelled ? '' : undefined}>{who(s.childId)}{comma}{t.from(clock(lang, s.starts), clock(lang, s.ends)).replace(/^De/, 'de')}</b>
                  {s.cancelled ? <small><em className="fam-tag" data-is="declined">{t.cancelled}</em> <bdi>{s.why}</bdi></small> : <small>{[s.room && `${t.room} ${own(s.room)}`, s.teacher && own(s.teacher)].filter(Boolean).join(comma)}</small>}
                </div>)}
                {d === met && <div style={{ '--dot': 'var(--color-ink)' } as CSSProperties}><b>{t.yourMeeting(clock(lang, data.meeting!.starts))}</b><small>{t.how3[data.meeting!.how]}</small><button type="button" className="fam-link -mb-2" onClick={openMeeting}>{t.changeOrCancel}</button></div>}
              </div>
            </li>
          ))}</ol>
          {!day && all.length > shown && <button type="button" className="btn fam-soft mt-2" onClick={() => setShown(shown + PAGE)}>{t.more}</button>}
        </section>
      </div>
    </div>
  );
}
