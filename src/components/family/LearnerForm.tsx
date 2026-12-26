'use client';

import { useState, type ReactNode } from 'react';
import { calculateAge } from '@/lib/coursesConfig';
import type { Gender } from '@/lib/family/types';
import { useFamily } from './FamilyArea';

export interface Learner { id?: string; me: boolean | null; name: string; born: string; gender: Gender | null }

/** Name, date of birth and group: for a new learner, one the centre added without them, or a correction. */
export function LearnerForm({ value, change, done, action, busy, children }: { value: Learner; change: (v: Learner) => void; done: () => void; action: string; busy?: boolean; children?: ReactNode }) {
  const { data, t } = useFamily(), f = t.form, [wrong, setWrong] = useState<Record<string, string>>({});
  const age = calculateAge(value.born, new Date(data.today + 'T12:00:00')) ?? -1;
  const check = () => {
    const bad = { ...(value.name.trim().length < 2 && { name: f.needName }), ...((age < 0 || age > 110) && { born: f.needBorn }), ...(!value.gender && { gender: f.needGender }) };
    setWrong(bad); if (!Object.keys(bad).length) done();
  };
  const set = (x: Partial<Learner>) => { change({ ...value, ...x }); setWrong({ ...wrong, [Object.keys(x)[0]]: '' }); };
  const field = (id: string) => ({ id, 'aria-invalid': wrong[id] ? true : undefined, 'aria-describedby': wrong[id] ? id + '-wrong' : undefined, className: 'fam-field' });
  const oops = (id: string) => wrong[id] && <p id={id + '-wrong'} role="alert" className="field-error">{wrong[id]}</p>;
  return (
    <form noValidate onSubmit={(e) => { e.preventDefault(); check(); }}>
      <label htmlFor="name">{value.me ? f.meName : f.childName}</label><input {...field('name')} dir="auto" maxLength={120} autoComplete={value.me ? 'name' : 'off'} value={value.name} onChange={(e) => set({ name: e.target.value })} />{oops('name')}
      <label htmlFor="born">{f.born}</label><input {...field('born')} type="date" max={data.today} min="1920-01-01" autoComplete={value.me ? 'bday' : 'off'} value={value.born} onChange={(e) => set({ born: e.target.value })} />{oops('born')}
      <p className="fam-label" id="gender">{value.me ? f.genderMe : f.gender}</p>
      <div className="fam-pick fam-pick-2" role="group" aria-labelledby="gender">{(['female', 'male'] as const).map((g) => <button key={g} type="button" aria-pressed={value.gender === g} onClick={() => set({ gender: g })}>{value.me ? (g === 'female' ? f.woman : f.man) : g === 'female' ? f.girl : f.boy}</button>)}</div>{oops('gender')}
      <button className="btn btn-ink mt-8 w-full" disabled={busy}>{action}</button>{children}
    </form>
  );
}
