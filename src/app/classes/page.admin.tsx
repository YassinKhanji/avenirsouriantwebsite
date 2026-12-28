'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Icon } from '@/components/family/drawings';
import { useAsked } from '@/components/staff/asked';
import { ClassPanel } from '@/components/staff/ClassPanel';
import { comma, usePanel, Waiting } from '@/components/staff/parts';
import { useRead, useStaff } from '@/components/staff/StaffArea';

export default function Classes() {
  const { t, lang, office } = useStaff(), list = useRead('classes.list'), router = useRouter(), making = usePanel<true>(), c = comma(lang);
  useAsked('class', () => making.show(true));
  return (
    <div className="fam-page">
      <div className="fam-head"><h1>{t.classes}</h1>{office && <button type="button" className="btn btn-ink" onClick={() => making.show(true)}><Icon name="plus" />{t.newClass}</button>}</div>
      {!list ? <Waiting /> : list.length ? <ul className="staff-classes">{list.map((k) => (
        <li key={k.id}><Link href={`/classes/${k.id}`} data-closed={!k.active || undefined}>
          <h2><bdi>{k.title}</bdi></h2><small>{k.room && `${t.room} ${k.room}`}{k.teacher && <>{k.room && c}<bdi>{k.teacher}</bdi></>}</small>
          <p>{k.capacity ? <span className="staff-fill" aria-hidden><i style={{ width: `${Math.min(100, (k.enrolled / k.capacity) * 100)}%` }} /></span> : null}<small>{t.places(k.enrolled, k.capacity)}</small>{!k.active && <em className="fam-tag" data-is="waitlist">{t.closedClass}</em>}</p>
        </Link></li>
      ))}</ul> : <p className="fam-card">{t.noClasses}</p>}
      {office && <ClassPanel key={making.key} open={!!making.now} close={making.hide} made={(id) => router.push(`/classes/${id}`)} />}
    </div>
  );
}
