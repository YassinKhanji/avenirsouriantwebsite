import 'server-only';
import { Refusal, type Input } from './http';

const bad = (field: string) => new Refusal(400, `invalid:${field}`);

/** One line of text, trimmed. `max` letters at most; empty is refused unless `optional`. */
export function text(input: Input, field: string, max: number, optional = false): string {
  const v = input[field];
  if (v == null && optional) return '';
  if (typeof v !== 'string') throw bad(field);
  const s = v.replace(/[\u0000-\u001f\u007f\s]+/g, ' ').trim();
  if (s.length > max || (!s && !optional)) throw bad(field);
  return s;
}
/** Text that keeps its line breaks (a note, an announcement). */
export function longText(input: Input, field: string, max: number, optional = false): string {
  const v = input[field];
  if (v == null && optional) return '';
  if (typeof v !== 'string') throw bad(field);
  const s = v.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').trim();
  if (s.length > max || (!s && !optional)) throw bad(field);
  return s;
}
export function email(input: Input, field = 'email'): string {
  const s = text(input, field, 254).toLowerCase();
  if (!/^[^\s@<>",;]+@[^\s@<>",;]+\.[^\s@<>",;.]{2,}$/.test(s)) throw bad(field);
  return s;
}
export function id(input: Input, field = 'id'): string {
  const v = input[field];
  if (typeof v !== 'string' || !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(v)) throw bad(field);
  return v;
}
export function whole(input: Input, field: string, min: number, max: number): number {
  const v = input[field];
  if (typeof v !== 'number' || !Number.isInteger(v) || v < min || v > max) throw bad(field);
  return v;
}
export function flag(input: Input, field: string): boolean {
  if (typeof input[field] !== 'boolean') throw bad(field);
  return input[field];
}
export function oneOf<const T extends string>(input: Input, field: string, allowed: readonly T[]): T {
  const v = input[field];
  if (!allowed.includes(v as T)) throw bad(field);
  return v as T;
}
export function date(input: Input, field: string): string {
  const v = input[field];
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) throw bad(field);
  const d = new Date(`${v}T00:00:00Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== v) throw bad(field);
  return v;
}
export function time(input: Input, field: string): string {
  const v = input[field];
  if (typeof v !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(v)) throw bad(field);
  return v;
}
/** Runs the reader only when the field was sent: a missing field means "leave it as it is". */
export function maybe<T>(input: Input, field: string, read: () => T): T | undefined {
  return input[field] === undefined ? undefined : read();
}
/** A date of birth: not one to come. */
export function born(input: Input, field = 'dateOfBirth'): string {
  const v = date(input, field);
  if (v > new Date().toISOString().slice(0, 10) || v < '1900-01-01') throw bad(field);
  return v;
}
/** Only the digits of what was typed, Arabic ones included. */
export function digits(input: Input, field: string): string {
  return text(input, field, 40, true).replace(/[٠-٩۰-۹]/g, (d) => String(d.charCodeAt(0) & 15)).replace(/\D/g, '');
}
