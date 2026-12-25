'use client';

import { useEffect, useState } from 'react';
import { familyApi } from '@/lib/family/api';
import type { How } from '@/lib/family/types';
import { capital, clock, longDay, plainDay, weekday } from '@/lib/family/words';
import { useFamily } from './FamilyArea';
import { Panel } from './Panel';

/** Book, move or cancel the meeting with the centre. An email goes out at once, so nothing is sent before the button that names the time. */
export function MeetingPanel({ open, close }: { open: boolean; close: () => void }) {
  const { data, t, lang, reload, say, failed } = useFamily(), now = data.meeting;
  const [how, setHow] = useState<How>(now?.how ?? 'centre');
  const [days, setDays] = useState<string[] | null>(null);
  const [day, setDay] = useState('');
  const [times, setTimes] = useState<string[] | null>(null);
  const [time, setTime] = useState('');
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);
  const [round, setRound] = useState(0);

  useEffect(() => {
    if (!open) return;
    let wanted = true;
    familyApi.freeDays(data.today).then((d) => { if (wanted) { setDays(d); setDay((was) => (d.includes(was) ? was : d[0] ?? '')); } }, () => { if (wanted) setDays([]); });
    return () => { wanted = false; };
  }, [open, data.today, round]);
  useEffect(() => {
    if (!open || !day) return;
    let wanted = true;
    familyApi.freeTimes(day).then((x) => { if (wanted) setTimes(x.filter((s) => s !== now?.starts)); }, () => { if (wanted) setTimes([]); });
    return () => { wanted = false; };
  }, [open, day, now?.starts, round]);

  const send = async (work: () => Promise<unknown>, done: string) => {
    setBusy(true);
    try { await work(); close(); setTime(''); setSure(false); say(done); await reload(); }
    catch (e) { failed(e); setTime(''); setRound(round + 1); } finally { setBusy(false); }
  };
  const named = time && `${plainDay(lang, time)}, ${clock(lang, time)}`.replace(',', lang === 'ar' ? '،' : ',');
  return (
    <Panel open={open} close={close} title={now ? t.sheetTitle : t.sheetNew}>
      {now ? <p className="mt-2"><b className="font-semibold text-ink">{capital(longDay(lang, now.starts))}{lang === 'ar' ? '، ' : ', '}{clock(lang, now.starts)}</b><br />{t.how3[now.how]}. {t.sheet}</p> : <p className="mt-2">{t.sheet}</p>}
      {now?.link && <a href={now.link} target="_blank" rel="noreferrer" className="btn btn-ink mt-4 w-full">{t.join}</a>}
      {!now && <><h3>{t.meetHow}</h3><div className="fam-pick">{(['centre', 'video', 'phone'] as const).map((h) => <button key={h} type="button" aria-pressed={how === h} onClick={() => setHow(h)}>{t.how3[h]}</button>)}</div></>}
      {days && !days.length ? <p className="mt-5">{t.noFree}</p> : <>
        <h3>{t.meetDay}</h3>
        <div className="fam-days">{(days ?? Array.from({ length: 6 }, (_, i) => String(i))).map((d) => days ? <button key={d} type="button" aria-pressed={d === day} aria-label={longDay(lang, d)} onClick={() => { setDay(d); setTime(''); setTimes(null); }}>{weekday(lang, d)}<b>{Number(d.slice(8))}</b></button> : <i key={d} />)}</div>
        <h3>{t.meetTime}</h3>
        {times && !times.length ? <p className="mt-2">{t.noTimes}</p> : <div className="fam-times">{times ? times.map((s) => <button key={s} type="button" aria-pressed={s === time} onClick={() => setTime(s)}>{clock(lang, s)}</button>) : Array.from({ length: 9 }, (_, i) => <i key={i} />)}</div>}
      </>}
      <div className="fam-panel-end">
        {time ? <button type="button" className="btn btn-ink w-full" disabled={busy} onClick={() => void send(() => (now ? familyApi.move(now.id, time) : familyApi.book(time, how)), now ? t.movedTo : t.booked)}>{(now ? t.move : t.book)(named)}</button>
          : sure && now ? <><p className="w-full font-semibold text-ink">{t.sureCancel}</p><button type="button" className="btn btn-ink" onClick={() => setSure(false)}>{t.keepMeeting}</button><button type="button" className="btn fam-soft" disabled={busy} onClick={() => void send(() => familyApi.cancel(now.id), t.meetingGone)}>{t.yesCancel}</button></>
          : <>{now && <button type="button" className="btn fam-soft" onClick={() => setSure(true)}>{t.cancelMeeting}</button>}<button type="button" className="btn fam-soft" onClick={close}>{t.close}</button></>}
      </div>
    </Panel>
  );
}
