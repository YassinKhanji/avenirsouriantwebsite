'use client';

import { useState } from 'react';
import { admin } from '@/lib/adminClient';
import { FALL_2026_COURSES } from '@/lib/coursesConfig';
import { courseName } from '@/lib/family/courses';
import type { ClassRow } from '@/server/admin/actions';
import { Field, FormPanel, Select, Tick, useAct } from './parts';
import { useRead, useStaff } from './StaffArea';

export function ClassPanel({ was, open, close, made }: { was?: ClassRow; open: boolean; close: () => void; made?: (id: string) => void }) {
  const { t, lang, say } = useStaff(), { busy, act } = useAct(), people = useRead('staff.names', {}, open);
  const [f, setF] = useState({ title: was?.title ?? '', courseId: was?.courseId ?? '', teacherId: was?.teacherId ? String(was.teacherId) : '', room: was?.room ?? '', capacity: was?.capacity ? String(was.capacity) : '', price: was?.priceCents ? String(was.priceCents / 100) : '', active: was?.active ?? true }), [bad, setBad] = useState(false);
  const set = (x: Partial<typeof f>) => setF({ ...f, ...x }), cents = Math.round(Number(f.price.replace(',', '.')) * 100), places = Number(f.capacity);
  const wrong = { title: !f.title.trim(), price: !!f.price && !(cents > 0), capacity: !!f.capacity && !(Number.isInteger(places) && places > 0) };
  const run = async () => {
    if (Object.values(wrong).some(Boolean)) { setBad(true); return say(t.missing); }
    let id = was?.id ?? '';
    if (await act(async () => { id = (await admin('classes.save', { ...(was && { id: was.id, active: f.active }), title: f.title.trim(), courseId: f.courseId, teacherId: f.teacherId ? Number(f.teacherId) : null, room: f.room.trim(), capacity: f.capacity ? places : null, priceCents: f.price ? cents : null })).id; }, t.saved)) { close(); if (!was) made?.(id); }
  };
  return (
    <FormPanel open={open} close={close} title={was ? t.editClass : t.newClass} action={t.save} run={() => void run()} busy={busy}>
      <Select label={t.course} value={f.courseId} change={(courseId) => set({ courseId, title: !f.title || f.title === courseName(f.courseId, lang) ? (courseId ? courseName(courseId, lang) : '') : f.title })} options={[['', t.none], ...FALL_2026_COURSES.map((c) => [c.id, courseName(c.id, lang)] as [string, string])]} />
      <Field label={t.className} dir="auto" value={f.title} bad={bad && wrong.title} onChange={(e) => set({ title: e.target.value })} />
      <Select label={t.teacher} value={f.teacherId} change={(teacherId) => set({ teacherId })} options={[['', t.none], ...(people ?? []).map((p) => [String(p.id), p.name] as [string, string])]} />
      <div className="staff-pair"><Field label={t.room} value={f.room} onChange={(e) => set({ room: e.target.value })} /><Field label={t.capacity} inputMode="numeric" value={f.capacity} bad={bad && wrong.capacity} onChange={(e) => set({ capacity: e.target.value })} /></div>
      <Field label={t.price} hint={t.priceHint} inputMode="decimal" value={f.price} bad={bad && wrong.price} onChange={(e) => set({ price: e.target.value })} />
      {was && <Tick label={t.openClass} on={f.active} change={(active) => set({ active })} />}
    </FormPanel>
  );
}
