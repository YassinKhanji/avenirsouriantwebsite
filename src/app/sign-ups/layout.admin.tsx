'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { Icon } from '@/components/family/drawings';
import { AddPanel, asked } from '@/components/staff/AddPanel';
import { Chips, Face, Find, moment, usePanel, Waiting } from '@/components/staff/parts';
import { useRead, useStaff } from '@/components/staff/StaffArea';
import { courseName } from '@/lib/family/courses';

const GROUPS = { new: ['new', 'contacted'], waitlist: ['waitlist'], placed: ['placed'], all: null };

/** The list stays while its lines are opened: beside it on a computer, in its place on a phone. */
export default function SignUps({ children }: { children: ReactNode }) {
  const { t, lang } = useStaff(), { id } = useParams<{ id?: string }>(), list = useRead('registrations.list'), router = useRouter(), adding = usePanel<true>(), { show } = adding;
  // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when the list opens
  useEffect(() => { if (asked.add) { asked.add = false; show(true); } }, []);
  const [group, setGroup] = useState<keyof typeof GROUPS>('new'), [word, setWord] = useState('');
  const inside = (g: keyof typeof GROUPS) => (list ?? []).filter((r) => !GROUPS[g] || GROUPS[g].includes(r.status));
  const name = (r: { courseId: string; courseTitle: string }) => courseName(r.courseId, lang, r.courseTitle), w = word.trim().toLowerCase();
  const hits = inside(w ? 'all' : group).filter((r) => !w || [r.studentName, r.contactName, r.contactEmail, r.contactPhone, name(r), r.courseTitle].join(' ').toLowerCase().includes(w));
  return (
    <div className="fam-page staff-split" data-open={id ? '' : undefined}>
      <section className="staff-list">
        <div className="fam-head"><h1>{t.signups}</h1><button type="button" className="btn btn-ink" onClick={() => show(true)}><Icon name="plus" />{t.addSignup}</button></div>
        <Find label={t.find} value={word} change={setWord} />
        {!w && <Chips value={group} change={setGroup} options={(['new', 'waitlist', 'placed', 'all'] as const).map((g) => [g, `${{ new: t.sNew, waitlist: t.sWait, placed: t.sPlaced, all: t.all }[g]}${list ? (lang === 'ar' ? '، ' : ', ') + inside(g).length : ''}`])} />}
        {!list ? <Waiting /> : hits.length ? <ul className="fam-rows fam-card !py-1">{hits.map((r) => (
          <li key={r.id}><Link href={`/sign-ups/${r.id}`} scroll={false} aria-current={r.id === id || undefined}><Face id={r.studentId ?? r.id} /><span><b><bdi>{r.studentName ?? r.contactName}</bdi></b><small>{name(r)}</small><small>{moment(lang, r.createdAt)}</small></span>{(w || group === 'all' || r.status === 'contacted') && <em className="fam-tag" data-is={r.status}>{t.tag[r.status]}</em>}<Icon name="next" /></Link></li>
        ))}</ul> : <p className="fam-card">{w ? t.nobody : t.noSignups}</p>}
        {!!list?.length && <a className="fam-link mt-2" href={`/api/admin/paper/?kind=list&lang=${lang}`} download>{t.excel}</a>}
      </section>
      <aside className="staff-pane">{children}</aside>
      <AddPanel key={adding.key} open={!!adding.now} close={adding.hide} made={(x) => { adding.hide(); setGroup('new'); setWord(''); router.push(`/sign-ups/${x}`, { scroll: false }); }} />
    </div>
  );
}
