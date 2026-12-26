'use client';

import { useState } from 'react';
import type { Language } from '@/contexts/LanguageContext';
import { admin } from '@/lib/adminClient';
import { calculateAge, FALL_2026_COURSES } from '@/lib/coursesConfig';
import { courseName } from '@/lib/family/courses';
import { todayHere } from '@/lib/family/view';
import { digits, latin } from '@/lib/typed';
import { Field, FormPanel, Pick, Select, useAct } from './parts';
import { useStaff } from './StaffArea';

const NAMES: [Language, string][] = [['fr', 'Français'], ['en', 'English'], ['ar', 'العربية']];
const OTHER = 'other', COURSES = FALL_2026_COURSES.filter((c) => c.isActive);
const START = { self: 'child' as 'child' | 'self', contact: '', phone: '', email: '', language: 'fr' as Language, relation: '', relationOther: '', student: '', born: '', gender: null as 'female' | 'male' | null, grade: '', course: '', courseOther: '', pay: null as 'Cash' | 'e-Transfer' | 'other' | null, payOther: '' };

/** The Forms page asks for this panel, then opens the list: it is asked for once, so going back does not open it again. */
export const asked = { add: false };

/** Types in a registration that came on paper: the same questions in the same order as the sheet. */
export function AddPanel({ open, close, made }: { open: boolean; close: () => void; made: (id: string) => void }) {
  const { t, lang, say } = useStaff(), { busy, act } = useAct(), [f, setF] = useState(START), [bad, setBad] = useState(false);
  const set = (x: Partial<typeof f>) => setF({ ...f, ...x }), own = f.self === 'self', words = (s: string) => s.trim();
  const wrong = {
    contact: !words(f.contact), phone: digits(f.phone).length < 2, email: !/^\S+@\S+\.\S{2,}$/.test(words(f.email)), student: !own && !words(f.student),
    born: !f.born || f.born > todayHere() || (own && (calculateAge(f.born) ?? 0) < 18), gender: !f.gender, course: !f.course || (f.course === OTHER && !words(f.courseOther)),
  };
  const run = async () => {
    if (Object.values(wrong).some(Boolean)) {
      setBad(true);
      // the form is longer than the screen: go to the first field that is missing
      requestAnimationFrame(() => document.querySelector<HTMLElement>('dialog[open] :is([aria-invalid="true"], [data-bad] :is(button, select))')?.focus());
      return say(t.missing);
    }
    let id = '';
    const course = COURSES.find((c) => c.id === f.course);
    if (await act(async () => {
      id = (await admin('registrations.add', {
        self: own, contactName: words(f.contact), contactPhone: latin(words(f.phone)), email: words(f.email), language: f.language, dateOfBirth: f.born, gender: f.gender, education: words(f.grade),
        ...(!own && { studentName: words(f.student), relationship: f.relation === OTHER ? words(f.relationOther) : f.relation }),
        courseId: course?.id ?? '', courseTitle: course?.name ?? words(f.courseOther), payment: f.pay === OTHER ? words(f.payOther) : (f.pay ?? ''),
      })).id;
    }, t.added1)) made(id);
  };
  return (
    <FormPanel open={open} close={close} title={t.addSignup} action={t.addSignup} run={() => void run()} busy={busy}>
      <p className="mt-1">{t.addText}</p>
      <Pick label={t.whoRegisters} value={f.self} change={(self) => set({ self })} options={[['child', t.aChild], ['self', t.anAdult]]} />
      <Field label={own ? t.fullName : t.contactName} dir="auto" autoComplete="off" value={f.contact} bad={bad && wrong.contact} onChange={(e) => set({ contact: e.target.value })} />
      <Field label={t.phone} type="tel" dir="ltr" autoComplete="off" value={f.phone} bad={bad && wrong.phone} onChange={(e) => set({ phone: e.target.value })} />
      <Field label={t.email} type="email" dir="ltr" autoComplete="off" value={f.email} bad={bad && wrong.email} onChange={(e) => set({ email: e.target.value })} />
      {!own && <Select label={t.relation} value={f.relation} change={(relation) => set({ relation })} options={[['', t.chooseOne], ['Mother', t.mother], ['Father', t.father], ['Legal Guardian', t.guardian], [OTHER, t.other]]} />}
      {!own && f.relation === OTHER && <Field label={t.which} dir="auto" value={f.relationOther} onChange={(e) => set({ relationOther: e.target.value })} />}
      <Pick label={t.language} value={f.language} change={(language) => set({ language })} options={NAMES.map(([l, n]) => [l, <span key={l} lang={l}>{n}</span>])} />
      {!own && <Field label={t.studentName} dir="auto" autoComplete="off" value={f.student} bad={bad && wrong.student} onChange={(e) => set({ student: e.target.value })} />}
      <Field label={t.born} hint={own ? t.over18 : undefined} type="date" max={todayHere()} value={f.born} bad={bad && wrong.born} onChange={(e) => set({ born: e.target.value })} />
      <div data-bad={(bad && wrong.gender) || undefined}><Pick label={t.groups} value={f.gender} change={(gender) => set({ gender })} options={[['female', t.girl], ['male', t.boy]]} /></div>
      <Field label={t.grade} dir="auto" value={f.grade} onChange={(e) => set({ grade: e.target.value })} />
      <div data-bad={(bad && wrong.course && !f.course) || undefined}><Select label={t.course} value={f.course} change={(course) => set({ course })} options={[['', t.chooseOne], ...COURSES.map((c) => [c.id, courseName(c.id, lang, c.name)] as [string, string]), [OTHER, t.other]]} /></div>
      {f.course === OTHER && <Field label={t.which} dir="auto" value={f.courseOther} bad={bad && wrong.course} onChange={(e) => set({ courseOther: e.target.value })} />}
      <Pick label={t.payBy} value={f.pay} change={(pay) => set({ pay })} options={[['Cash', t.cash], ['e-Transfer', t.transfer], ['other', t.other]]} />
      {f.pay === OTHER && <Field label={t.which} dir="auto" value={f.payOther} onChange={(e) => set({ payOther: e.target.value })} />}
      <p className="mt-6">{t.keepPaper}</p>
    </FormPanel>
  );
}
