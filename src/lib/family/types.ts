import type { Language } from '@/contexts/LanguageContext';
import type { FamilyView, Texts } from '@/server/familyView';

/** What the screens show, made in view.ts from the server's answer. Days are `2027-01-05`, moments `2027-01-05T18:15`, on the centre's clock. */
export type Words = Record<Language, string>;
export type Gender = 'female' | 'male';
export type Status = FamilyView['registrations'][number]['status'];
export type Mark = FamilyView['attendance'][number]['mark'];
export type How = 'centre' | 'video' | 'phone';
export interface Course { id: string; courseId: string; title: string; status: Status; canWithdraw: boolean; klass: { room: string; teacher: string; days: string[]; hours: [string, string] | null } | null }
export interface Child { id: string; name: string; age: number | null; born: string | null; gender: Gender | null; me: boolean; picture: string; courses: Course[]; attendance: { day: string; mark: Mark }[]; notes: { id: string; day: string; teacher: string; text: string }[] }
export interface Session { id: string; childId: string; starts: string; ends: string; room: string; teacher: string; cancelled: boolean; why: string }
export interface FamilyData {
  today: string;
  person: { name: string; phone: string; email: string; language: Language };
  children: Child[];
  /** Asked for before there was an account, so tied to nobody yet. */
  loose: { id: string; title: string; courseId: string; status: Status }[];
  sessions: Session[];
  news: { id: string; texts: Texts }[];
  meeting: { id: string; starts: string; how: How; link: string | null } | null;
  /** In dollars. Above 0: owed; below 0: paid in advance. Worked out by the server only. */
  balance: number;
  counted: { key: string; name: string; month: string; sessions: number; amount: number; what: string }[];
  payments: { id: string; day: string; amount: number; method: 'cash' | 'e-transfer' | 'other' | 'card' | null }[];
  online: boolean;
}
export interface NewLearner { me: boolean; name: string; born: string; gender: Gender }
/** The server said no: `code` is one of the short codes of docs/BACKEND.md, or `offline`. */
export class FamilyError extends Error { constructor(public code: string) { super(code); } }
