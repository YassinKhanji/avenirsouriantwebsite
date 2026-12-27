'use client';

import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import { Icon } from '@/components/family/drawings';
import { Panel } from '@/components/family/Panel';
import { courseName } from '@/lib/family/courses';
import { Find, Waiting } from './parts';
import { useRead, useStaff } from './StaffArea';

const plain = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/** Every family, learner, sign-up and class, from any page. */
export function Search({ open, close }: { open: boolean; close: () => void }) {
  const { t } = useStaff();
  return <Panel open={open} close={close} title={t.search}>{open && <Inside close={close} />}</Panel>;
}

function Inside({ close }: { close: () => void }) {
  const { t, lang, office } = useStaff(), [word, setWord] = useState(''), w = plain(word.trim()), n = w.replace(/\D/g, '');
  const families = useRead('families.list', {}, office), signups = useRead('registrations.list', {}, office), classes = useRead('classes.list');
  const has = (...x: (string | null)[]) => plain(x.filter(Boolean).join(' ')).includes(w);
  const found: [string, ReactNode[]][] = !w ? [] : [
    [t.families, (families ?? []).filter((f) => has(f.name, f.email, f.phone, ...f.students) || (n.length > 2 && f.phone.replace(/\D/g, '').includes(n))).slice(0, 6).map((f) => <Line key={f.id} to={`/families/${f.id}`} name={f.name || f.email} more={f.students.join(', ')} close={close} />)],
    [t.classes, (classes ?? []).filter((k) => has(k.title, k.teacher)).slice(0, 5).map((k) => <Line key={k.id} to={`/classes/${k.id}`} name={k.title} more={k.teacher ?? ''} close={close} />)],
    [t.signups, (signups ?? []).filter((r) => has(r.studentName, r.contactName, r.contactEmail)).slice(0, 5).map((r) => <Line key={r.id} to={`/sign-ups/${r.id}`} name={r.studentName ?? r.contactName} more={courseName(r.courseId, lang, r.courseTitle)} tag={<em className="fam-tag" data-is={r.status}>{t.tag[r.status]}</em>} close={close} />)],
  ];
  const some = found.filter(([, x]) => x.length);
  return (
    <div className="staff-found">
      <Find label={office ? t.searchHint : t.searchClass} value={word} change={setWord} focus />
      {w && (office && !families ? <Waiting /> : some.length ? some.map(([name, lines]) => <section key={name}><h3>{name}</h3><ul className="fam-rows">{lines}</ul></section>) : <p className="fam-empty">{t.nobody}</p>)}
    </div>
  );
}

const Line = ({ to, name, more, tag, close }: { to: string; name: string; more: string; tag?: ReactNode; close: () => void }) => (
  <li><Link href={to} onClick={close}><span><b><bdi>{name}</bdi></b>{more && <small><bdi>{more}</bdi></small>}</span>{tag}<Icon name="next" /></Link></li>
);
