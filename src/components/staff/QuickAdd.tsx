'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Icon } from '@/components/family/drawings';
import { Panel } from '@/components/family/Panel';
import { money } from '@/lib/family/words';
import { ask } from './asked';
import { MoneyPanel } from './FamilyPanels';
import { MessagePanel } from './MessagePanel';
import { Find, usePanel, Waiting } from './parts';
import { useRead, useStaff } from './StaffArea';

/** What the office adds most, one tap from any page. */
export function QuickAdd({ open, close }: { open: boolean; close: () => void }) {
  const { t } = useStaff(), router = useRouter(), panel = usePanel<{ what: 'message' } | { what: 'who' } | { what: 'pay'; id: string; name: string; owed: number }>(), last = panel.last, on = !!panel.now;
  const lines = [
    ['signups', t.signupShort, () => { ask('signup'); router.push('/sign-ups'); }],
    ['payments', t.payShort, () => panel.show({ what: 'who' })],
    ['schedule', t.meetShort, () => router.push('/meetings')],
    ['send', t.messageShort, () => panel.show({ what: 'message' })],
  ] as const;
  return (
    <>
      <Panel open={open} close={close} title={t.add}><ul className="fam-rows">{lines.map(([icon, name, go]) => <li key={icon}><button type="button" onClick={() => { close(); go(); }}><Icon name={icon} /><span><b>{name}</b></span><Icon name="next" /></button></li>)}</ul></Panel>
      {last?.what === 'message' && <MessagePanel key={panel.key} open={on} close={panel.hide} />}
      {last?.what === 'who' && <WhoPays key={panel.key} open={on} close={panel.hide} pick={(f) => panel.show({ what: 'pay', ...f })} />}
      {last?.what === 'pay' && <MoneyPanel key={panel.key} family={last.id} name={last.name} kind="payment" owed={last.owed} open={on} close={panel.hide} />}
    </>
  );
}

/** Those who owe come first; the next panel already holds the amount. */
function WhoPays({ open, close, pick }: { open: boolean; close: () => void; pick: (f: { id: string; name: string; owed: number }) => void }) {
  const { t, lang } = useStaff(), list = useRead('families.list', {}, open), [word, setWord] = useState(''), w = word.trim().toLowerCase();
  const hits = (list ?? []).filter((f) => !w || [f.name, f.email, f.phone, ...f.students].join(' ').toLowerCase().includes(w)).sort((a, b) => b.balanceCents - a.balanceCents).slice(0, 8);
  return (
    <Panel open={open} close={close} title={t.payFrom}>
      <Find label={t.findFamily} value={word} change={setWord} />
      {!list ? <Waiting /> : hits.length ? <ul className="fam-rows mt-1">{hits.map((f) => <li key={f.id}><button type="button" onClick={() => pick({ id: f.id, name: f.name || f.email, owed: f.balanceCents / 100 })}><span><b><bdi>{f.name || f.email}</bdi></b><small><bdi>{f.students.join(', ')}</bdi></small></span>{f.balanceCents > 0 && <strong>{money(lang, f.balanceCents / 100)}</strong>}<Icon name="next" /></button></li>)}</ul> : <p className="fam-empty">{t.nobody}</p>}
    </Panel>
  );
}
