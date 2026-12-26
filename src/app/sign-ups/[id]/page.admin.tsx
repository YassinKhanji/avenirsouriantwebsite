'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { Icon } from '@/components/family/drawings';
import { Panel } from '@/components/family/Panel';
import { birthday, Face, Field, FormPanel, moment, useAct, usePanel, Waiting, Writing } from '@/components/staff/parts';
import { useRead, useStaff } from '@/components/staff/StaffArea';
import { admin } from '@/lib/adminClient';
import { calculateAge } from '@/lib/coursesConfig';
import { courseName, courseWhen } from '@/lib/family/courses';
import { firstName, todayHere } from '@/lib/family/view';
import type { Registration } from '@/server/admin/actions';

const LANGUAGES: Record<string, string> = { en: 'English', fr: 'Français', ar: 'العربية' };
/** Already shown above, or of no use to the centre. */
const SHOWN = /^(name|email|phone|language|course|courseid|student|date of birth|session$)/i;

export default function SignUp() {
  const { id } = useParams<{ id: string }>(), { t, lang } = useStaff(), list = useRead('registrations.list'), r = list?.find((x) => x.id === id);
  const { busy, act } = useAct(), panel = usePanel<'place' | 'options'>();
  if (!list) return <Waiting />;
  if (!r) return <><Link href="/sign-ups" className="fam-back"><Icon name="back" />{t.signups}</Link><p className="fam-empty">{t.errors.not_found}</p></>;
  const age = r.dateOfBirth ? calculateAge(r.dateOfBirth) : null, close = panel.hide;
  // the website keeps its own short English words: said here in the reader's language
  const girl = /^female$/i.test(r.answers.gender ?? '');
  const ASKED: Record<string, string> = { gender: t.group, relationship: t.relation, education: t.grade, payment: t.payBy };
  const SAID: Record<string, string> = { female: t.girl, male: t.boy, mother: t.mother, father: t.father, 'legal guardian': t.guardian, cash: t.cash, 'e-transfer': t.transfer };
  const when = r.source !== 'learn-arabic' && courseWhen(r.courseId, lang, r.answers.gender ? (girl ? 'female' : 'male') : null);
  const to = async (status: Registration['status']) => { if (await act(() => admin('registrations.update', { id, status }), t.tag[status], () => admin('registrations.update', { id, status: r.status }))) close(); };
  return (
    <>
      <Link href="/sign-ups" scroll={false} className="fam-back staff-phone"><Icon name="back" />{t.signups}</Link>
      <div className="flex items-center gap-4"><Face id={r.studentId ?? r.id} large /><div><h2><bdi>{r.studentName ?? r.contactName}</bdi></h2>{age !== null && <small>{t.age(age)}</small>}</div></div>
      <p className="mt-4"><em className="fam-tag" data-is={r.status}>{t.tag[r.status]}</em></p>
      <dl className="fam-facts">
        <dt>{t.course}</dt><dd>{courseName(r.courseId, lang, r.courseTitle)}{when && <><br />{when}</>}</dd>
        {r.studentName && r.studentName !== r.contactName && <><dt>{t.by}</dt><dd><bdi>{r.contactName}</bdi></dd></>}
        {r.contactPhone && <><dt>{t.phone}</dt><dd><a dir="ltr" href={`tel:${r.contactPhone.replace(/[^\d+]/g, '')}`}>{r.contactPhone}</a></dd></>}
        {r.contactEmail && <><dt>{t.email}</dt><dd><a dir="ltr" href={`mailto:${r.contactEmail}`}>{r.contactEmail}</a></dd></>}
        <dt>{t.language}</dt><dd>{LANGUAGES[r.language] ?? r.language}</dd>
        {r.dateOfBirth && <><dt>{t.born}</dt><dd>{birthday(lang, r.dateOfBirth)}</dd></>}
        <dt>{t.sent}</dt><dd>{moment(lang, r.createdAt)}</dd>
        {Object.entries(r.answers).filter(([k, v]) => v && v !== 'Does not apply' && !SHOWN.test(k)).map(([k, v]) => <div key={k} className="contents"><dt>{ASKED[k] ?? k}</dt><dd dir="auto">{(ASKED[k] && SAID[v.toLowerCase()]) || v}</dd></div>)}
        {r.staffNote && <><dt>{t.teamNote}</dt><dd dir="auto">{r.staffNote}</dd></>}
      </dl>
      <div className="staff-buttons">{r.status !== 'placed' && <button type="button" className="btn btn-ink" onClick={() => panel.show('place')}>{t.confirm}</button>}<button type="button" className="btn fam-soft" onClick={() => panel.show('options')}>{t.options}</button><a className="btn fam-soft" href={`/api/admin/paper/?kind=registration&lang=${lang}&id=${id}`} target="_blank" rel="noopener">{t.printIt}</a></div>
      {r.accountId && <Link href={`/families/${r.accountId}`} className="fam-link mt-2">{t.openFamily}</Link>}
      {panel.last === 'place' && <PlacePanel key={panel.key} r={r} open={!!panel.now} close={close} />}
      {panel.last === 'options' && <Options key={panel.key} r={r} open={!!panel.now} close={close} to={to} busy={busy} />}
    </>
  );
}

function PlacePanel({ r, open, close }: { r: Registration; open: boolean; close: () => void }) {
  const { t, lang, say } = useStaff(), { busy, act } = useAct(), classes = useRead('classes.list', {}, open);
  const [chosen, setChosen] = useState<string | null>(null), [name, setName] = useState(r.contactName), [born, setBorn] = useState(''), [email, setEmail] = useState(''), [since, setSince] = useState(todayHere()), [bad, setBad] = useState(false);
  const free = (classes ?? []).filter((c) => c.active).sort((a, b) => Number(b.courseId === r.courseId) - Number(a.courseId === r.courseId)), alone = !r.studentId;
  const pick = chosen ?? free.find((c) => c.courseId === r.courseId && !(c.capacity && c.enrolled >= c.capacity))?.id ?? null;
  const run = async () => {
    if (!pick || (alone && (!name.trim() || (!r.contactEmail && !r.accountId && !email.trim())))) { setBad(true); return say(t.missing); }
    const who = firstName(r.studentName ?? name);
    if (await act(() => admin('registrations.place', { id: r.id, classId: pick, ...(since && { since }), ...(alone && { studentName: name.trim(), ...(born && { dateOfBirth: born }), email: r.contactEmail || email.trim() }) }), t.placed(who))) close();
  };
  return (
    <FormPanel open={open} close={close} title={t.confirm} action={t.confirm} run={() => void run()} busy={busy || (!!classes && !free.length)}>
      {alone && <><Field label={t.who} value={name} bad={bad && !name.trim()} onChange={(e) => setName(e.target.value)} /><Field label={t.born} type="date" value={born} onChange={(e) => setBorn(e.target.value)} />{!r.contactEmail && !r.accountId && <Field label={t.email} type="email" dir="ltr" value={email} bad={bad && !email.trim()} onChange={(e) => setEmail(e.target.value)} />}</>}
      <h3>{t.inWhich}</h3>
      {!classes ? <Waiting /> : free.length ? <ul className="staff-pick">{free.map((c) => { const full = !!c.capacity && c.enrolled >= c.capacity; return (
        <li key={c.id}><button type="button" aria-pressed={c.id === pick} disabled={full} onClick={() => setChosen(c.id)}><b><bdi>{c.title}</bdi></b><small>{full ? t.full : t.places(c.enrolled, c.capacity)}{c.teacher && <>{lang === 'ar' ? '، ' : ', '}<bdi>{c.teacher}</bdi></>}</small></button></li>); })}</ul>
        : <><p className="mt-2">{t.noClassYet}</p><Link href="/classes" className="fam-link">{t.classes}</Link></>}
      {free.length > 0 && <Field label={t.since} hint={t.sinceHint} type="date" value={since} onChange={(e) => setSince(e.target.value)} />}
      {free.length > 0 && <p className="mt-4">{t.mailOne}</p>}
    </FormPanel>
  );
}

function Options({ r, open, close, to, busy }: { r: Registration; open: boolean; close: () => void; to: (s: Registration['status']) => Promise<void>; busy: boolean }) {
  const { t } = useStaff(), { busy: saving, act } = useAct(), [note, setNote] = useState(r.staffNote);
  const ways = ([['waitlist', t.toWaiting], ['contacted', t.toContacted], ['new', t.toNew], ['declined', t.toDeclined]] as const).filter(([s]) => s !== r.status && !(s === 'new' && r.status === 'contacted'));
  return (
    <Panel open={open} close={close} title={t.options}>
      {r.status !== 'placed' && <ul className="staff-menu">{ways.map(([s, n]) => <li key={s}><button type="button" disabled={busy} data-red={s === 'declined' || undefined} onClick={() => void to(s)}>{n}</button></li>)}</ul>}
      <Writing label={t.teamNote} hint={t.teamNoteHint} value={note} change={setNote} />
      <div className="fam-panel-end"><button type="button" className="btn btn-ink" disabled={saving || note === r.staffNote} onClick={() => void act(() => admin('registrations.update', { id: r.id, staffNote: note.trim() }), t.saved).then((ok) => ok && close())}>{t.save}</button><button type="button" className="btn fam-soft" onClick={close}>{t.close}</button></div>
    </Panel>
  );
}
