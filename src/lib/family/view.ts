import type { Language } from '@/contexts/LanguageContext';
import { calculateAge } from '@/lib/coursesConfig';
import type { FamilyView } from '@/server/familyView';
import type { FamilyData } from './types';

export type Answer = FamilyView & { account: { email: string; name: string; phone: string; language: Language } };
const THINGS = ['kite', 'boat', 'pear', 'fish', 'moon', 'bell'];
const toronto = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto', ...o });
const dayOf = (moment: string | Date) => toronto({ year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(moment));
export const todayHere = () => dayOf(new Date());
export const nowHere = () => `${todayHere()}T${toronto({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date())}`;
export const firstName = (name: string) => name.trim().split(/\s+/)[0];

/** The server's tables, gathered around each learner. */
export function toView(a: Answer): FamilyData {
  const today = todayHere();
  const born = (s: string) => calculateAge(s, new Date(today + 'T12:00:00'));
  const children: FamilyData['children'] = a.students.map((s, i) => {
    const classes = a.classes.filter((c) => c.studentId === s.id);
    const klass = (id: string, room: string, teacher: string | null) => {
      const next = a.sessions.filter((x) => x.classId === id && x.date >= today && !x.cancelled);
      const same = next.length > 0 && next.every((x) => x.starts === next[0].starts && x.ends === next[0].ends);
      return { room, teacher: teacher ?? '', days: next.map((x) => x.date), hours: same ? ([next[0].starts, next[0].ends] as [string, string]) : null };
    };
    const asked = a.registrations.filter((r) => r.studentId === s.id).map((r) => {
      const c = r.status === 'placed' ? classes.find((x) => x.courseId === r.courseId) : undefined;
      return { id: r.id, courseId: r.courseId, title: r.courseTitle, status: r.status, canWithdraw: r.canWithdraw, klass: c ? klass(c.classId, c.room, c.teacher) : null };
    });
    // a class the centre chose itself, without a request
    const given = classes.filter((c) => !asked.some((r) => r.klass && r.courseId === c.courseId)).map((c) => ({ id: c.classId, courseId: c.courseId, title: c.title, status: 'placed' as const, canWithdraw: false, klass: klass(c.classId, c.room, c.teacher) }));
    return {
      id: s.id, name: s.fullName, age: s.dateOfBirth ? born(s.dateOfBirth) : null, born: s.dateOfBirth, gender: s.gender, me: s.isSelf, picture: THINGS[i % THINGS.length],
      courses: [...asked, ...given].sort((x, y) => Number(y.status === 'placed') - Number(x.status === 'placed')),
      attendance: a.attendance.filter((x) => x.studentId === s.id).map((x) => ({ day: x.date, mark: x.mark })).sort((x, y) => x.day.localeCompare(y.day)),
      notes: a.notes.filter((n) => n.studentId === s.id).map((n) => ({ id: n.id, day: dayOf(n.createdAt), teacher: n.teacher, text: n.body })),
    };
  });
  const meeting = a.appointments.filter((m) => m.status === 'booked' && m.canChange).at(-1);
  const counted = new Map<string, FamilyData['counted'][number]>();
  for (const l of a.money.lines) {
    if (l.kind === 'payment') continue;
    const name = a.students.find((s) => s.id === l.studentId)?.fullName ?? '';
    const key = l.kind === 'class' ? `${l.studentId} ${l.date.slice(0, 7)}` : l.id;
    const row = counted.get(key) ?? { key, name, month: l.date.slice(0, 7), sessions: 0, amount: 0, what: l.kind === 'class' ? '' : l.description };
    if (l.kind === 'class') row.sessions++;
    row.amount += l.cents / 100;
    counted.set(key, row);
  }
  return {
    today, children,
    person: { name: a.account.name, phone: a.account.phone, email: a.account.email, language: a.account.language },
    loose: a.registrations.filter((r) => !r.studentId && r.status !== 'withdrawn').map((r) => ({ id: r.id, title: r.courseTitle, courseId: r.courseId, status: r.status })),
    sessions: a.sessions.flatMap((s) => a.classes.filter((c) => c.classId === s.classId).map((c) => ({ id: s.id + c.studentId, childId: c.studentId, starts: `${s.date}T${s.starts}`, ends: `${s.date}T${s.ends}`, room: s.room, teacher: c.teacher ?? '', cancelled: s.cancelled, why: s.note }))),
    news: a.announcements.filter((n) => Date.now() - Date.parse(n.createdAt) < 30 * 864e5).slice(0, 3).map((n) => ({ id: n.id, texts: n.texts })),
    meeting: meeting ? { id: meeting.id, starts: `${meeting.date}T${meeting.time}`, how: meeting.kind === 'in-person' ? 'centre' : meeting.virtualOption === 'phone' ? 'phone' : 'video', link: meeting.meetingLink } : null,
    balance: a.money.balanceCents / 100, online: a.money.online,
    counted: [...counted.values()],
    payments: a.money.lines.filter((l) => l.kind === 'payment').map((l) => ({ id: l.id, day: l.date, amount: l.cents / 100, method: l.method })),
  };
}
