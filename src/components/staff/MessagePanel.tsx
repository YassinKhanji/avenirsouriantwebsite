'use client';

import { useState } from 'react';
import type { Language } from '@/contexts/LanguageContext';
import { admin } from '@/lib/adminClient';
import { Field, FormPanel, Pick, Select, useAct, Writing } from './parts';
import { useRead, useStaff } from './StaffArea';

const NAMES: [Language, string][] = [['fr', 'Français'], ['en', 'English'], ['ar', 'العربية']];

/** A message on the families' page, in one, two or three languages. */
export function MessagePanel({ open, close }: { open: boolean; close: () => void }) {
  const { t, lang, say } = useStaff(), { busy, act } = useAct(), classes = useRead('classes.list', {}, open);
  const [to, setTo] = useState(''), [now, setNow] = useState<Language>(lang), [bad, setBad] = useState(false);
  const [texts, setTexts] = useState<Partial<Record<Language, { title: string; body: string }>>>({});
  const one = texts[now] ?? { title: '', body: '' }, set = (x: Partial<typeof one>) => { setBad(false); setTexts({ ...texts, [now]: { ...one, ...x } }); };
  const run = async () => {
    const written = NAMES.map(([l]) => l).filter((l) => texts[l]?.title.trim() || texts[l]?.body.trim()), half = written.find((l) => !texts[l]!.title.trim() || !texts[l]!.body.trim());
    if (!written.length || half) { if (half) setNow(half); setBad(true); return say(t.missing); }
    let id = '';
    if (await act(async () => { id = (await admin('announcements.add', { ...(to && { classId: to }), texts: Object.fromEntries(written.map((l) => [l, { title: texts[l]!.title.trim(), body: texts[l]!.body.trim() }])) })).id; }, t.mSent, () => admin('announcements.archive', { id, archived: true }))) close();
  };
  return (
    <FormPanel open={open} close={close} title={t.newMessage} action={t.send} run={() => void run()} busy={busy}>
      <Select label={t.toWhom} value={to} change={setTo} options={[['', t.everyone], ...(classes ?? []).filter((c) => c.active).map((c) => [c.id, c.title] as [string, string])]} />
      <Pick label={t.language} value={now} change={setNow} options={NAMES.map(([l, n]) => [l, <span key={l} lang={l}>{n}{texts[l]?.title.trim() && texts[l]?.body.trim() ? ' ✓' : ''}</span>])} />
      <small className="mt-2 block">{t.mLang}</small>
      <Field label={t.mTitle} dir="auto" lang={now} maxLength={160} bad={bad && !one.title.trim()} value={one.title} onChange={(e) => set({ title: e.target.value })} />
      <Writing label={t.mBody} bad={bad && !one.body.trim()} value={one.body} change={(body) => set({ body })} />
    </FormPanel>
  );
}
