'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Icon } from '@/components/family/drawings';
import { ClassPanel } from '@/components/staff/ClassPanel';
import { comma, usePanel, Waiting } from '@/components/staff/parts';
import { useRead, useStaff } from '@/components/staff/StaffArea';

export default function Classes() {
  const { t, lang, office } = useStaff(), list = useRead('classes.list'), router = useRouter(), making = usePanel<true>(), c = comma(lang);
  return (
    <div className="staff-page">
      <div className="staff-title"><h1>{t.classes}</h1>{office && <button type="button" className="btn btn-ink" onClick={() => making.show(true)}>{t.newClass}</button>}</div>
      <div className="staff-column">
        {!list ? <Waiting /> : list.length ? <ul className="fam-rows">{list.map((k) => (
          <li key={k.id}><Link href={`/classes/${k.id}`}><span><b><bdi>{k.title}</bdi></b><small>{[k.room && `${t.room} ${k.room}`, t.places(k.enrolled, k.capacity)].filter(Boolean).join(c)}{k.teacher && <>{c}<bdi>{k.teacher}</bdi></>}</small></span>{!k.active && <em className="fam-tag" data-is="waitlist">{t.closedClass}</em>}<Icon name="next" /></Link></li>
        ))}</ul> : <p className="fam-empty">{t.noClasses}</p>}
      </div>
      {office && <ClassPanel key={making.key} open={!!making.now} close={making.hide} made={(id) => router.push(`/classes/${id}`)} />}
    </div>
  );
}
