'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { Language } from '@/contexts/LanguageContext';
import { admin } from '@/lib/adminClient';
import { todayHere } from '@/lib/family/view';
import { money } from '@/lib/family/words';
import { cents as toCents, latin } from '@/lib/typed';
import { changes, DeleteLink, DeletePanel, Field, FormPanel, Pick, Tick, useAct, Waiting } from './parts';
import { useRead, useStaff } from './StaffArea';

const NAMES: [Language, string][] = [['fr', 'Français'], ['en', 'English'], ['ar', 'العربية']];
interface Common { open: boolean; close: () => void }

export function FamilyPanel({ was, owed = 0, open, close, made }: Common & { was?: { id: string; name: string; email: string; phone: string; language: string; disabled: boolean }; /** what they still owe, in dollars */ owed?: number; made?: (id: string) => void }) {
  const { t, lang, say, failed } = useStaff(), router = useRouter(), [sure, setSure] = useState(false), [going, setGoing] = useState(false), { busy, act } = useAct(), [start] = useState({ name: was?.name ?? '', email: was?.email ?? '', phone: was?.phone ?? '', language: (was?.language ?? 'fr') as Language, disabled: was?.disabled ?? false }), [f, setF] = useState(start), [bad, setBad] = useState(false);
  const run = async () => {
    if (!f.name.trim() || !f.email.includes('@')) { setBad(true); return say(t.missing); }
    let id = '';
    const { disabled, ...now } = { ...f, name: f.name.trim(), email: f.email.trim(), phone: latin(f.phone.trim()) }, only = was && changes(start, { ...now, disabled });
    if (only && !Object.keys(only).length) return close();
    if (await act(async () => { id = (await admin('families.save', only ? { id: was!.id, ...only } : now)).id; }, t.saved)) { close(); if (!was) made?.(id); }
  };
  const remove = async () => {
    setGoing(true);
    // off the page before anything is read again: it is no longer there
    try { await admin('families.delete', { id: was!.id }); close(); router.replace('/families'); say(t.familyDeleted); } catch (e) { failed(e); setGoing(false); }
  };
  if (was && sure) return <DeletePanel open={open} close={close} back={() => setSure(false)} title={t.deleteFamilyQ} name={was.name || was.email} text={t.deleteFamilyText} more={owed > 0 ? t.deleteOwes(money(lang, owed)) : undefined} action={t.deleteFamily} run={() => void remove()} busy={going} />;
  return (
    <FormPanel open={open} close={close} title={was ? t.editFamily : t.newFamily} action={t.save} run={() => void run()} busy={busy}>
      <Field label={t.name} dir="auto" value={f.name} bad={bad && !f.name.trim()} onChange={(e) => setF({ ...f, name: e.target.value })} />
      <Field label={t.phone} type="tel" dir="ltr" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
      <Field label={t.email} type="email" dir="ltr" value={f.email} bad={bad && !f.email.includes('@')} onChange={(e) => setF({ ...f, email: e.target.value })} />
      <Pick label={t.language} value={f.language} change={(language) => setF({ ...f, language })} options={NAMES.map(([l, n]) => [l, <span key={l} lang={l}>{n}</span>])} />
      {was && <Tick label={t.blockIt} on={f.disabled} change={(disabled) => setF({ ...f, disabled })} />}
      {was && <DeleteLink onClick={() => setSure(true)}>{t.deleteFamily}</DeleteLink>}
    </FormPanel>
  );
}

export function LearnerPanel({ family, was, open, close }: Common & { family: string; was?: { id: string; fullName: string; dateOfBirth: string | null; gender: 'female' | 'male' | null } }) {
  const { t, say } = useStaff(), [sure, setSure] = useState(false), { busy, act } = useAct(), [start] = useState({ fullName: was?.fullName ?? '', dateOfBirth: was?.dateOfBirth ?? '', gender: was?.gender ?? null }), [f, setF] = useState(start), [bad, setBad] = useState(false);
  const run = async () => {
    if (!f.fullName.trim()) { setBad(true); return say(t.missing); }
    const only = changes(start, { ...f, fullName: f.fullName.trim() });
    if (was && !Object.keys(only).length) return close();
    if (await act(async () => { if (was) return void await admin('students.save', { id: was.id, ...only }); const { id } = await admin('students.save', { accountId: family, ...only }); if (f.gender) await admin('students.save', { id, gender: f.gender }); }, t.saved)) close();
  };
  const remove = async () => { if (await act(() => admin('students.delete', { id: was!.id }), t.learnerDeleted)) close(); };
  if (was && sure) return <DeletePanel open={open} close={close} back={() => setSure(false)} title={t.deleteLearnerQ} name={was.fullName} text={t.deleteLearnerText} action={t.deleteLearner} run={() => void remove()} busy={busy} />;
  return (
    <FormPanel open={open} close={close} title={was ? t.editLearner : t.addLearner} action={t.save} run={() => void run()} busy={busy}>
      <Field label={t.name} dir="auto" value={f.fullName} bad={bad && !f.fullName.trim()} onChange={(e) => setF({ ...f, fullName: e.target.value })} />
      <Field label={t.born} type="date" value={f.dateOfBirth} onChange={(e) => setF({ ...f, dateOfBirth: e.target.value })} />
      <Pick label={t.groups} value={f.gender} change={(gender) => setF({ ...f, gender })} options={[['female', t.girl], ['male', t.boy]]} />
      {was && <DeleteLink onClick={() => setSure(true)}>{t.deleteLearner}</DeleteLink>}
    </FormPanel>
  );
}

export function PutPanel({ who, already, open, close }: Common & { who: { id: string; fullName: string }; already: string[] }) {
  const { t, say } = useStaff(), { busy, act } = useAct(), classes = useRead('classes.list', {}, open), [chosen, setChosen] = useState<string | null>(null), [since, setSince] = useState(todayHere()), list = (classes ?? []).filter((c) => c.active && !already.includes(c.id));
  const run = async () => { if (!chosen) return say(t.inWhich); if (await act(() => admin('enrolments.set', { classId: chosen, studentId: who.id, active: true, ...(since && { since }) }), t.placed(who.fullName.split(' ')[0]), () => admin('enrolments.set', { classId: chosen, studentId: who.id, active: false }))) close(); };
  return (
    <FormPanel open={open} close={close} title={t.inWhich} action={t.putInClass} run={() => void run()} busy={busy}>
      {!classes ? <Waiting /> : list.length ? <ul className="staff-pick">{list.map((c) => { const full = !!c.capacity && c.enrolled >= c.capacity; return <li key={c.id}><button type="button" disabled={full} aria-pressed={c.id === chosen} onClick={() => setChosen(c.id)}><b><bdi>{c.title}</bdi></b><small>{full ? t.full : t.places(c.enrolled, c.capacity)}</small></button></li>; })}</ul> : <p className="fam-empty">{t.noClassYet}</p>}
      {list.length > 0 && <Field label={t.since} hint={t.sinceHint} type="date" value={since} onChange={(e) => setSince(e.target.value)} />}
      {list.length > 0 && <p className="mt-4">{t.mailOne}</p>}
    </FormPanel>
  );
}

export function MoneyPanel({ family, name, kind, owed, open, close }: Common & { family: string; name: string; kind: 'payment' | 'charge'; owed: number }) {
  const { t, lang, say } = useStaff(), { busy, act } = useAct(), [amount, setAmount] = useState(kind === 'payment' && owed > 0 ? String(owed) : ''), [method, setMethod] = useState<'cash' | 'e-transfer' | 'other'>('cash'), [date, setDate] = useState(todayHere()), [what, setWhat] = useState(''), [bad, setBad] = useState(false);
  const cents = toCents(amount) ?? 0;
  const run = async () => {
    if (!(cents > 0) || !date || (kind === 'charge' && !what.trim())) { setBad(true); return say(t.missing); }
    let id = '';
    if (await act(async () => { id = (await admin('money.add', { accountId: family, kind, cents, date, ...(kind === 'payment' && { method }), description: what.trim() })).id; }, t.recorded(money(lang, cents / 100)), () => admin('money.void', { id, voided: true }))) close();
  };
  return (
    <FormPanel open={open} close={close} title={kind === 'payment' ? t.record : t.charge} action={kind === 'payment' && cents > 0 ? `${t.record}${lang === 'ar' ? '، ' : ', '}${money(lang, cents / 100)}` : kind === 'payment' ? t.record : t.charge} run={() => void run()} busy={busy}>
      <p className="mt-2"><bdi>{name}</bdi></p>
      <Field label={t.amount} inputMode="decimal" dir="ltr" value={amount} bad={bad && !(cents > 0)} onChange={(e) => setAmount(e.target.value)} />
      {kind === 'payment' ? <Pick value={method} change={setMethod} options={[['cash', t.cash], ['e-transfer', t.transfer], ['other', t.other]]} /> : <Field label={t.whatFor} dir="auto" value={what} bad={bad && !what.trim()} onChange={(e) => setWhat(e.target.value)} />}
      <Field label={t.date} type="date" value={date} bad={bad && !date} onChange={(e) => setDate(e.target.value)} />
    </FormPanel>
  );
}
