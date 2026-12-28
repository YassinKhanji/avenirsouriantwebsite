'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { Icon } from '@/components/family/drawings';
import { useAsked } from '@/components/staff/asked';
import { FamilyPanel } from '@/components/staff/FamilyPanels';
import { Chips, comma, Find, usePanel, Waiting } from '@/components/staff/parts';
import { useRead, useStaff } from '@/components/staff/StaffArea';
import { money } from '@/lib/family/words';

export default function Families() {
  const { t, lang } = useStaff(), list = useRead('families.list'), router = useRouter(), making = usePanel<true>(), c = comma(lang);
  useAsked('family', () => making.show(true));
  const [group, setGroup] = useState<'all' | 'owes'>(useSearchParams().has('owes') ? 'owes' : 'all'), [word, setWord] = useState(''), w = word.trim().toLowerCase(), owing = (list ?? []).filter((f) => f.balanceCents > 0).sort((a, b) => b.balanceCents - a.balanceCents);
  const hits = w ? (list ?? []).filter((f) => [f.name, f.email, f.phone, f.phone.replace(/\D/g, ''), ...f.students].join(' ').toLowerCase().includes(w)) : group === 'owes' ? owing : (list ?? []);
  return (
    <div className="fam-page">
      <div className="fam-head"><h1>{t.families}</h1><button type="button" className="btn btn-ink" onClick={() => making.show(true)}><Icon name="plus" />{t.newFamily}</button></div>
      <div className="staff-column">
        <Find label={t.findFamily} value={word} change={setWord} />
        {!w && <Chips value={group} change={setGroup} options={[['all', `${t.all}${list ? c + list.length : ''}`], ['owes', `${t.owes}${list ? c + owing.length : ''}`]]} />}
        {!list ? <Waiting /> : hits.length ? <ul className="fam-rows fam-card !py-1">{hits.map((f) => <li key={f.id}><Link href={`/families/${f.id}`}><span><b><bdi>{f.name || f.email}</bdi></b><small><bdi>{f.students.join(', ')}</bdi></small></span>{f.balanceCents > 0 && <strong>{money(lang, f.balanceCents / 100)}</strong>}<Icon name="next" /></Link></li>)}</ul> : <p className="fam-card">{w ? t.nobody : group === 'owes' ? t.everyonePaid : t.noFamilies}</p>}
      </div>
      <FamilyPanel key={making.key} open={!!making.now} close={making.hide} made={(id) => router.push(`/families/${id}`)} />
    </div>
  );
}
