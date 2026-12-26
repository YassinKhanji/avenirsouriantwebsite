'use client';

import { useState } from 'react';
import { useFamily } from '@/components/family/FamilyArea';
import { firstName } from '@/lib/family/view';
import { clock, own, plainDay, weekday } from '@/lib/family/words';

const PAGE = 7;

export default function SchedulePage() {
  const { data, t, lang, openMeeting } = useFamily();
  const [shown, setShown] = useState(PAGE);
  const comma = lang === 'ar' ? '، ' : ', ';
  const met = data.meeting?.starts.slice(0, 10);
  const all = [...new Set([...data.sessions.map((s) => s.starts.slice(0, 10)), ...(met ? [met] : [])])].filter((d) => d >= data.today).sort(), days = all.slice(0, shown);
  const who = (id: string) => { const c = data.children.find((x) => x.id === id); return c?.me ? t.you : own(firstName(c?.name ?? '')); };
  return (
    <div className="fam-in fam-page">
      <h1>{t.schedule}</h1>
      {days.length ? <p className="mt-1">{days.length > 1 ? t.week(plainDay(lang, days[0]), plainDay(lang, days.at(-1)!)) : plainDay(lang, days[0])}</p> : <p className="fam-empty">{t.noDays}</p>}
      <ol className="mt-5 max-w-3xl">{days.map((d) => (
        <li key={d} className="fam-day" data-today={d === data.today || undefined}>
          <p>{weekday(lang, d)}<b>{Number(d.slice(8))}</b></p>
          <div>
            {data.sessions.filter((s) => s.starts.startsWith(d)).map((s) => <div key={s.id}>
              <b data-off={s.cancelled ? '' : undefined}>{who(s.childId)}{comma}{t.from(clock(lang, s.starts), clock(lang, s.ends)).replace(/^De/, 'de')}</b>
              {s.cancelled ? <><em className="fam-tag" data-is="declined">{t.cancelled}</em> <small><bdi>{s.why}</bdi></small></> : <small>{[s.room && `${t.room} ${own(s.room)}`, s.teacher && own(s.teacher)].filter(Boolean).join(comma)}</small>}
            </div>)}
            {d === met && <div><b>{t.yourMeeting(clock(lang, data.meeting!.starts))}</b><small>{t.how3[data.meeting!.how]}</small><br /><button type="button" className="fam-link" onClick={openMeeting}>{t.changeOrCancel}</button></div>}
          </div>
        </li>
      ))}</ol>
      {all.length > shown && <button type="button" className="btn fam-soft mt-4" onClick={() => setShown(shown + PAGE)}>{t.more}</button>}
    </div>
  );
}
