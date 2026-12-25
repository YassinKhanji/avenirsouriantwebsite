'use client';

import { useState } from 'react';
import { Panel } from '@/components/family/Panel';
import { comma, Days, Find, FormPanel, fullDay, hour, Pick, useAct, usePanel, Waiting } from '@/components/staff/parts';
import { useRead, useStaff } from '@/components/staff/StaffArea';
import { admin } from '@/lib/adminClient';
import { CAPACITY_PER_SLOT, generateBaseSlots } from '@/lib/appointmentSlots';
import type { How } from '@/lib/family/types';
import { nowHere, todayHere } from '@/lib/family/view';
import { plainDay } from '@/lib/family/words';
import type { Meeting } from '@/server/admin/actions';

const plus = (day: string, n: number) => new Date(Date.parse(day) + n * 864e5).toISOString().slice(0, 10);
const howOf = (m: Meeting): How => (m.kind === 'in-person' ? 'centre' : m.virtualOption === 'phone' ? 'phone' : 'video');

export default function Meetings() {
  const { t, lang } = useStaff(), today = todayHere(), now = nowHere(), days = Array.from({ length: 21 }, (_, i) => plus(today, i));
  const list = useRead('meetings.list', { from: plus(today, -14), to: days.at(-1) }), { busy, act } = useAct(), c = comma(lang);
  const booked = (list ?? []).filter((m) => m.status === 'booked'), ahead = booked.filter((m) => `${m.date}T${m.time}` >= now), gone = booked.filter((m) => `${m.date}T${m.time}` < now);
  const [chosen, setChosen] = useState<string | null>(null), day = chosen ?? ahead[0]?.date ?? days[0];
  const [moving, setMoving] = useState<Meeting | null>(null), panel = usePanel<{ m: Meeting } | { free: string }>(), last = panel.last;
  const at = (d: string, time: string) => booked.filter((m) => m.date === d && m.time === time);
  const slots = generateBaseSlots(day).filter((s) => `${day}T${s.time}` >= now || at(day, s.time).length);
  const move = (time: string) => { const m = moving!; void act(() => admin('meetings.change', { id: m.id, to: 'move', date: day, time }), t.mMoved, () => admin('meetings.change', { id: m.id, to: 'move', date: m.date, time: m.time })).then((ok) => { if (ok) setMoving(null); }); };
  return (
    <div className="staff-page">
      <h1>{t.meetings}</h1>
      {!list ? <Waiting /> : <div className="staff-two">
        <section>
          {moving ? <div className="fam-news staff-moving"><p><b><bdi>{moving.contactName}</bdi></b>{t.time}</p><button type="button" className="fam-link" onClick={() => setMoving(null)}>{t.keep}</button></div> : <p className="mt-1">{t.twoAtOnce}</p>}
          <Days label={t.whichDay} value={day} change={setChosen} days={days.map((d) => { const n = booked.filter((m) => m.date === d).length; return { key: d, day: d, todo: n > 0, more: n ? c + n : '' }; })} />
          <h2 className="mt-5">{fullDay(lang, day)}</h2>
          <div className="staff-slots">{slots.map((s) => { const here = at(day, s.time); return (
            <div key={s.time}><b>{hour(lang, s.time)}</b>
              {here.map((m) => <button key={m.id} type="button" className="staff-booked" disabled={!!moving} onClick={() => panel.show({ m })}><bdi>{m.contactName}</bdi></button>)}
              {Array.from({ length: Math.max(0, CAPACITY_PER_SLOT - here.length) }, (_, i) => <button key={i} type="button" className="staff-free" disabled={busy || `${day}T${s.time}` < now} onClick={() => (moving ? move(s.time) : panel.show({ free: s.time }))}>{t.free}</button>)}
            </div>); })}</div>
        </section>
        {gone.length > 0 && <section><h2>{t.cameQ}</h2><ul className="fam-rows">{gone.map((m) => <li key={m.id}><div><span><b><bdi>{m.contactName}</bdi></b><small>{fullDay(lang, m.date)}{c}{hour(lang, m.time)}</small></span><div className="staff-yesno">{(['done', 'missed'] as const).map((x) => <button key={x} type="button" disabled={busy} onClick={() => void act(() => admin('meetings.mark', { id: m.id, status: x }), t.saved, () => admin('meetings.mark', { id: m.id, status: x === 'done' ? 'missed' : 'done' }))}>{x === 'done' ? t.came : t.missed}</button>)}</div></div></li>)}</ul></section>}
      </div>}
      {last && 'm' in last && <OnePanel key={panel.key} m={last.m} open={!!panel.now} close={panel.hide} move={() => { panel.hide(); setMoving(last.m); }} />}
      {last && 'free' in last && <BookPanel key={panel.key} day={day} time={last.free} open={!!panel.now} close={panel.hide} />}
    </div>
  );
}

function OnePanel({ m, open, close, move }: { m: Meeting; open: boolean; close: () => void; move: () => void }) {
  const { t, lang } = useStaff(), { busy, act } = useAct(), [sure, setSure] = useState(false), c = comma(lang);
  return (
    <Panel open={open} close={close} title={m.contactName}>
      <p className="mt-2"><b className="font-semibold text-ink">{fullDay(lang, m.date)}{c}{hour(lang, m.time)}</b><br />{t.how3[howOf(m)]}</p>
      <dl className="fam-facts">{m.students && <><dt>{t.learners}</dt><dd dir="auto">{m.students}</dd></>}{m.contactPhone && <><dt>{t.phone}</dt><dd><a dir="ltr" href={`tel:${m.contactPhone.replace(/[^\d+]/g, '')}`}>{m.contactPhone}</a></dd></>}<dt>{t.email}</dt><dd><a dir="ltr" href={`mailto:${m.contactEmail}`}>{m.contactEmail}</a></dd></dl>
      {m.meetingLink && <a href={m.meetingLink} target="_blank" rel="noreferrer" className="btn btn-green mt-5 w-full">{t.join}</a>}
      <div className="fam-panel-end">{sure ? <><p className="w-full font-semibold text-ink">{t.sureMeeting}</p><button type="button" className="btn btn-ink" onClick={() => setSure(false)}>{t.keep}</button><button type="button" className="btn fam-soft" disabled={busy} onClick={() => void act(() => admin('meetings.change', { id: m.id, to: 'cancel' }), t.mGone).then((ok) => ok && close())}>{t.yesCancel}</button></> : <><button type="button" className="btn btn-ink" onClick={move}>{t.move}</button><button type="button" className="btn fam-soft" onClick={() => setSure(true)}>{t.cancelMeeting}</button></>}</div>
    </Panel>
  );
}

function BookPanel({ day, time, open, close }: { day: string; time: string; open: boolean; close: () => void }) {
  const { t, lang, say } = useStaff(), { busy, act } = useAct(), families = useRead('families.list', {}, open), [word, setWord] = useState(''), [who, setWho] = useState<string | null>(null), [how, setHow] = useState<How>('centre');
  const w = word.trim().toLowerCase(), hits = (families ?? []).filter((f) => !f.disabled && (!w || [f.name, f.email, f.phone, ...f.students].join(' ').toLowerCase().includes(w))).slice(0, 6);
  const run = async () => { if (!who) return say(t.whichFamily); if (await act(() => admin('meetings.book', { accountId: who, date: day, time, ...(how === 'centre' ? { kind: 'in-person' } : { kind: 'virtual', virtualOption: how === 'phone' ? 'phone' : 'meet' }) }), t.mBooked)) close(); };
  return (
    <FormPanel open={open} close={close} title={t.whichFamily} action={t.bookFor(`${plainDay(lang, day)}${comma(lang)}${hour(lang, time)}`)} run={() => void run()} busy={busy}>
      <div className="mt-4"><Find label={t.findFamily} value={word} change={setWord} /></div>
      {hits.length ? <ul className="staff-pick">{hits.map((f) => <li key={f.id}><button type="button" aria-pressed={f.id === who} onClick={() => setWho(f.id)}><b><bdi>{f.name || f.email}</bdi></b><small><bdi>{f.students.join(', ')}</bdi></small></button></li>)}</ul> : families ? <p className="fam-empty">{t.nobody}</p> : <Waiting />}
      <Pick label={t.how} value={how} change={setHow} options={(['centre', 'video', 'phone'] as const).map((h) => [h, t.how3[h]])} />
    </FormPanel>
  );
}
