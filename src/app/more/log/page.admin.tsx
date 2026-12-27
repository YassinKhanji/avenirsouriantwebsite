'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Icon } from '@/components/family/drawings';
import { moment, Waiting } from '@/components/staff/parts';
import { useRead, useStaff } from '@/components/staff/StaffArea';
import { admin } from '@/lib/adminClient';

export default function Log() {
  const { t, lang, failed } = useStaff(), first = useRead('audit.list'), [older, setOlder] = useState<NonNullable<typeof first>>([]), [end, setEnd] = useState(false), all = [...(first ?? []), ...older], did: Record<string, string> = t.did;
  const more = () => void admin('audit.list', { before: all.at(-1)!.id }).then((x) => { setOlder([...older, ...x]); setEnd(x.length < 100); }, failed);
  return (
    <div className="fam-page">
      <Link href="/more" className="fam-back"><Icon name="back" />{t.more}</Link>
      <h1 className="mb-1">{t.log}</h1><p className="mt-1">{t.logText}</p>
      <div className="staff-column">{!first ? <Waiting /> : <ul className="fam-rows fam-card !py-1">{all.map((l) => <li key={l.id}><div className="staff-line"><span><b><bdi>{l.staff}</bdi></b> {did[l.action] ?? l.action}<small>{moment(lang, l.at)}</small></span></div></li>)}</ul>}
        {first && first.length >= 100 && !end && <button type="button" className="btn fam-soft mt-5" onClick={more}>{t.older}</button>}</div>
    </div>
  );
}
