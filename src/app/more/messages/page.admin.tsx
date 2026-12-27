'use client';

import Link from 'next/link';
import { Icon } from '@/components/family/drawings';
import { MessagePanel } from '@/components/staff/MessagePanel';
import { comma, moment, useAct, usePanel, Waiting } from '@/components/staff/parts';
import { useRead, useStaff } from '@/components/staff/StaffArea';
import { admin } from '@/lib/adminClient';

export default function Messages() {
  const { t, lang } = useStaff(), list = useRead('announcements.list')?.filter((n) => !n.archived), { busy, act } = useAct(), writing = usePanel<true>(), c = comma(lang);
  return (
    <div className="fam-page">
      <Link href="/more" className="fam-back"><Icon name="back" />{t.more}</Link>
      <div className="fam-head"><h1>{t.messages}</h1><button type="button" className="btn btn-ink" onClick={() => writing.show(true)}>{t.newMessage}</button></div>
      <div className="staff-column">{!list ? <Waiting /> : list.length ? <ul className="staff-notes fam-card !py-1">{list.map((n) => { const x = n.texts[lang] ?? n.texts.fr ?? n.texts.en ?? n.texts.ar!; return <li key={n.id}><b dir="auto">{x.title}</b><p dir="auto">{x.body}</p><small><bdi>{n.classTitle ?? t.everyone}</bdi>{c}{moment(lang, n.createdAt)}{c}<bdi>{n.author}</bdi></small><button type="button" className="fam-link" disabled={busy} onClick={() => void act(() => admin('announcements.archive', { id: n.id, archived: true }), t.takenDown, () => admin('announcements.archive', { id: n.id, archived: false }))}>{t.takeDown}</button></li>; })}</ul> : <p className="fam-empty">{t.noMessages}</p>}</div>
      <MessagePanel key={writing.key} open={!!writing.now} close={writing.hide} />
    </div>
  );
}
