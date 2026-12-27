import type { Language } from '@/contexts/LanguageContext';
import { FamilyError, type FamilyData, type How, type NewLearner } from './types';
import { nowHere, toView, type Answer } from './view';

/** The only door to the family's data: the addresses of docs/BACKEND.md. Every refusal becomes a FamilyError with its code. */
async function call<T>(address: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(address, body === undefined ? { cache: 'no-store' } : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  } catch { throw new FamilyError('offline'); }
  const answer = await res.json().catch(() => null);
  if (!res.ok || !answer) throw new FamilyError(answer?.error ?? 'offline');
  return answer as T;
}
const at = (starts: string) => ({ date: starts.slice(0, 10), time: starts.slice(11, 16) });

export const familyApi = {
  sendCode: (email: string, language: Language) => call('/api/family/code/', { email, language }),
  signIn: (email: string, code: string, language: Language) => call('/api/family/verify/', { email, code, language }),
  signOut: () => call('/api/family/sign-out/', {}),
  load: async (): Promise<FamilyData> => toView(await call<Answer>('/api/family/dashboard/')),
  savePerson: (p: { name: string; phone: string; language: Language }) => call('/api/family/profile/', p),
  /** Adds a learner, or corrects the one named by `id`. */
  saveLearner: async (l: NewLearner, id?: string) => (await call<{ id: string }>('/api/family/student/', { id, fullName: l.name, dateOfBirth: l.born, gender: l.gender, isSelf: l.me })).id,
  register: (studentId: string, courseId: string) => call('/api/family/register/', { studentId, courseId }),
  /** Goes to Stripe's page for what is owed. */
  pay: async () => { location.assign((await call<{ url: string }>('/api/family/pay/', {})).url); },
  paid: async (session: string) => (await call<{ paid: boolean }>('/api/family/pay/', { session })).paid,
  withdraw: (id: string) => call('/api/family/withdraw/', { id }),
  book: (starts: string, how: How) => call('/api/family/appointment/', { action: 'book', ...at(starts), ...(how === 'centre' ? { kind: 'in-person' } : { kind: 'virtual', virtualOption: how === 'phone' ? 'phone' : 'meet' }) }),
  move: (id: string, starts: string) => call('/api/family/appointment/', { action: 'move', id, ...at(starts) }),
  cancel: (id: string) => call('/api/family/appointment/', { action: 'cancel', id }),
  /** The next days that still have a free quarter of an hour. */
  freeDays: async (today: string): Promise<string[]> => {
    const next = new Date(today.slice(0, 7) + '-15T12:00:00Z'); next.setUTCMonth(next.getUTCMonth() + 1);
    const months = await Promise.all([today.slice(0, 7), next.toISOString().slice(0, 7)].map((m) => call<{ days: Record<string, { availableSlots: number }> }>(`/api/appointments/?month=${m}`)));
    return months.flatMap((m) => Object.entries(m.days)).filter(([d, n]) => d > today && n.availableSlots > 0).map(([d]) => d).sort().slice(0, 14);
  },
  freeTimes: async (day: string): Promise<string[]> => (await call<{ slots: { time: string; available: boolean }[] }>(`/api/appointments/?date=${day}`)).slots.filter((s) => s.available).map((s) => `${day}T${s.time}`).filter((s) => s > nowHere()),
};
