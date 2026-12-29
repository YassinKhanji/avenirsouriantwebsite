'use client';

import { useEffect, useId, useRef, useState, type InputHTMLAttributes, type ReactNode } from 'react';
import { Icon } from '@/components/family/drawings';
import { Panel } from '@/components/family/Panel';
import { todayHere } from '@/lib/family/view';
import { capital, clock, longDay, weekday } from '@/lib/family/words';
import type { Language } from '@/contexts/LanguageContext';
import { refresh, useStaff } from './StaffArea';

export const comma = (l: Language) => (l === 'ar' ? '، ' : ', ');
export const hour = (l: Language, time: string) => clock(l, `2027-01-01T${time}`);
export const fullDay = (l: Language, day: string) => capital(longDay(l, day));
export const birthday = (l: Language, day: string) => new Intl.DateTimeFormat(l === 'ar' ? 'ar-u-nu-latn' : l + '-CA', { timeZone: 'UTC', year: 'numeric', month: 'long', day: 'numeric' }).format(new Date(day));
/** The moment something was written, on the centre's clock. */
export const moment = (l: Language, iso: string) => new Intl.DateTimeFormat(l === 'ar' ? 'ar-u-nu-latn' : l + '-CA', { timeZone: 'America/Toronto', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(iso)).replace('a.m.', 'AM').replace('p.m.', 'PM');

export function Field({ label, hint, bad, ...input }: { label: string; hint?: string; bad?: boolean } & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return <div className="staff-field"><label htmlFor={id}>{label}</label>{hint && <small>{hint}</small>}<input id={id} className="fam-field" aria-invalid={bad || undefined} {...input} /></div>;
}
export function Writing({ label, hint, bad, value, change }: { label: string; hint?: string; bad?: boolean; value: string; change: (v: string) => void }) {
  const id = useId();
  return <div className="staff-field"><label htmlFor={id}>{label}</label>{hint && <small>{hint}</small>}<textarea id={id} rows={3} dir="auto" className="fam-field" aria-invalid={bad || undefined} value={value} onChange={(e) => change(e.target.value)} /></div>;
}
export function Select({ label, value, change, options }: { label: string; value: string; change: (v: string) => void; options: [string, string][] }) {
  const id = useId();
  return <div className="staff-field"><label htmlFor={id}>{label}</label><select id={id} className="fam-field" value={value} onChange={(e) => change(e.target.value)}>{options.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></div>;
}
export function Pick<V extends string>({ label, value, change, options }: { label?: string; value: V | null; change: (v: V) => void; options: [V, ReactNode][] }) {
  return <div className="staff-field" role="group" aria-label={label}>{label && <b>{label}</b>}<div className="fam-pick" data-of={options.length}>{options.map(([v, n]) => <button key={v} type="button" aria-pressed={v === value} onClick={() => change(v)}>{n}</button>)}</div></div>;
}
export const Tick = ({ label, on, change }: { label: string; on: boolean; change: (on: boolean) => void }) => <label className="staff-tick"><span>{label}</span><input type="checkbox" role="switch" checked={on} onChange={(e) => change(e.target.checked)} /></label>;
export function Chips<V extends string>({ value, change, options }: { value: V; change: (v: V) => void; options: [V, string][] }) {
  return <div className="fam-chips">{options.map(([v, n]) => <button key={v} type="button" aria-pressed={v === value} onClick={() => change(v)}>{n}</button>)}</div>;
}
export const Find = ({ label, value, change, focus }: { label: string; value: string; change: (v: string) => void; focus?: boolean }) => <div className="staff-find"><Icon name="search" /><input type="search" className="fam-field" placeholder={label} aria-label={label} autoFocus={focus} value={value} onChange={(e) => change(e.target.value)} /></div>;
/** Two or three parts of one page: buttons on a phone, side by side on a computer. */
export function Tabs<V extends string>({ value, change, options }: { value: V; change: (v: V) => void; options: [V, string][] }) {
  return <div className="staff-tabs" data-of={options.length}>{options.map(([v, n]) => <button key={v} type="button" aria-pressed={v === value} onClick={() => change(v)}>{n}</button>)}</div>;
}
/** The ways to reach someone, one tap each. */
export function Reach({ phone, email, children }: { phone: string; email: string; children?: ReactNode }) {
  const { t } = useStaff();
  return <div className="staff-reach">{phone && <a href={`tel:${phone.replace(/[^\d+]/g, '')}`}><Icon name="phone" />{t.call}</a>}{email && <a href={`mailto:${email}`}><Icon name="mail" />{t.write}</a>}{children}</div>;
}
export const Waiting = () => { const { t } = useStaff(); return <div role="status" className="fam-wait staff-wait"><span className="sr-only">{t.loading}</span><i /><i /><i /></div>; };

/** A row of days. The chosen one is brought into view. */
export function Days({ label, value, change, days }: { label: string; value?: string; change: (key: string) => void; days: { key: string; day: string; todo?: boolean; more?: string }[] }) {
  const { t, lang } = useStaff(), row = useRef<HTMLDivElement>(null), today = todayHere();
  useEffect(() => { const on = row.current?.querySelector<HTMLElement>('[aria-pressed="true"]'); if (on) row.current!.scrollTo({ left: on.offsetLeft - (row.current!.clientWidth - on.offsetWidth) / 2 }); }, [value]);
  return <div ref={row} className="fam-days staff-days" role="group" aria-label={label}>{days.map((d) => <button key={d.key} type="button" aria-pressed={d.key === value} aria-label={fullDay(lang, d.day) + (d.more ?? '')} data-todo={d.todo || undefined} onClick={() => change(d.key)}>{d.day === today ? t.todayShort : weekday(lang, d.day)}<b>{Number(d.day.slice(8))}</b></button>)}</div>;
}

/** One bar for each month; only the last one is lit, and says its amount. The others say theirs when pointed at. */
export const Bars = ({ of, label }: { of: { key: string; name: string; short: string; value: number; says: string }[]; label: string }) => { const top = Math.max(1, ...of.map((b) => b.value)); return (
  <ol className="staff-bars" aria-label={label}>{of.map((b) => <li key={b.key} tabIndex={0} aria-label={`${b.name}: ${b.says}`}><b aria-hidden>{b.says}</b><i aria-hidden style={{ height: `${(b.value / top) * 100}%` }} /><span aria-hidden>{b.short}</span></li>)}</ol>
); };

/** Runs one change, reads the screen again, says so. Answers true when it was saved. */
export function useAct() {
  const { say, failed } = useStaff(), [busy, setBusy] = useState(false);
  const act = async (work: () => Promise<unknown>, done: string, undo?: () => Promise<unknown>) => {
    setBusy(true);
    try { await work(); await refresh(); say(done, undo); return true; } catch (e) { failed(e); return false; } finally { setBusy(false); }
  };
  return { busy, act };
}
/** What this person changed since the panel opened, and nothing else: a colleague's change to another field stays. */
export const changes = <T extends object>(was: T, now: T): Partial<T> => Object.fromEntries(Object.entries(now).filter(([k, v]) => v !== was[k as keyof T])) as Partial<T>;
/** A form in a panel: made new each time it opens, one button that names what it does. */
export function FormPanel({ open, close, title, action, run, busy, children }: { open: boolean; close: () => void; title: string; action: string; run: () => void; busy?: boolean; children: ReactNode }) {
  return (
    <Panel open={open} close={close} title={title}>
      <form noValidate onSubmit={(e) => { e.preventDefault(); if (!busy) run(); }}>
        {children}
        <div className="fam-panel-end"><button className="btn btn-ink" disabled={busy}>{action}</button></div>
      </form>
    </Panel>
  );
}

export const DeleteLink = ({ onClick, children }: { onClick: () => void; children: ReactNode }) => <button type="button" className="fam-link staff-red mt-4" onClick={onClick}>{children}</button>;
/** Asks once more before a person is deleted, in the panel they were opened in. */
export function DeletePanel({ open, close, back, title, name, text, more, action, run, busy }: { open: boolean; close: () => void; back: () => void; title: string; name: string; text: string; more?: string; action: string; run: () => void; busy: boolean }) {
  const { t } = useStaff();
  return (
    <Panel open={open} close={close} title={title}>
      <p className="mt-2 font-semibold"><bdi>{name}</bdi></p>
      <p className="mt-3">{text}</p>
      {more && <p className="mt-3 font-semibold">{more}</p>}
      <div className="fam-panel-end staff-sure"><button type="button" className="btn" disabled={busy} onClick={back}>{t.keepIt}</button><button type="button" className="btn staff-delete" disabled={busy} onClick={run}>{action}</button></div>
    </Panel>
  );
}

/** One of the page's panels. What it shows stays while it slides away, and it is made new each time it opens. */
export function usePanel<T>() {
  const [s, set] = useState<{ now: T | null; last: T | null; key: number }>({ now: null, last: null, key: 0 });
  return { ...s, show: (x: T) => set((o) => ({ now: x, last: x, key: o.key + 1 })), hide: () => set((o) => ({ ...o, now: null })) };
}
