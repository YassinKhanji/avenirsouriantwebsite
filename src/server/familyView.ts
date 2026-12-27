import 'server-only';
import { rows } from './db';
import { payReady } from './pay';

/** An announcement in the languages the centre wrote it in, one at least. */
export type Texts = Partial<Record<'en' | 'fr' | 'ar', { title: string; body: string }>>;

export interface FamilyView {
  students: { id: string; fullName: string; dateOfBirth: string | null; gender: 'female' | 'male' | null; isSelf: boolean }[];
  registrations: { id: string; studentId: string | null; courseId: string; courseTitle: string; status: 'received' | 'waitlist' | 'placed' | 'declined' | 'withdrawn'; canWithdraw: boolean; createdAt: string }[];
  appointments: { id: string; date: string; time: string; kind: 'virtual' | 'in-person'; virtualOption: 'meet' | 'phone' | null; meetingLink: string | null; students: string; status: 'booked' | 'cancelled' | 'done' | 'missed'; canChange: boolean }[];
  classes: { classId: string; studentId: string; title: string; courseId: string; teacher: string | null; room: string }[];
  /** From 7 days ago to 60 days ahead. */
  sessions: { id: string; classId: string; date: string; starts: string; ends: string; room: string; cancelled: boolean; note: string }[];
  announcements: { id: string; classId: string | null; texts: Texts; createdAt: string }[];
  attendance: { studentId: string; classId: string; date: string; mark: 'present' | 'late' | 'absent' | 'excused' }[];
  notes: { id: string; studentId: string; classId: string | null; body: string; teacher: string; createdAt: string }[];
  /** `class`: a class attended, at the price of that day with the family discount. */
  money: { /** paying by card on this page is open */ online: boolean; balanceCents: number; lines: { id: string; studentId: string | null; classId: string | null; kind: 'class' | 'charge' | 'payment'; cents: number; date: string; method: 'cash' | 'e-transfer' | 'other' | 'card' | null; description: string }[] };
}

/** Everything one family may see, and nothing of any other family: each query starts from the account. */
export async function familyView(account: string): Promise<FamilyView> {
  const mine = 'select id from centre.students where account_id = $1';
  const myClasses = `select class_id from centre.enrolments where active and student_id in (${mine})`;
  const v = [account];
  const [students, registrations, appointments, classes, sessions, announcements, attendance, notes, lines] = await Promise.all([
    rows(`select id, full_name as "fullName", date_of_birth as "dateOfBirth", gender, is_self as "isSelf" from centre.students where account_id = $1 order by created_at`, v),
    rows(`select id, student_id as "studentId", course_id as "courseId", course_title as "courseTitle",
            case when status in ('new', 'contacted') then 'received' else status end as status, status in ('new', 'contacted', 'waitlist') as "canWithdraw", created_at as "createdAt"
          from centre.registrations where account_id = $1 order by created_at desc`, v),
    rows(`select id, on_date as date, at_time as time, kind, virtual_option as "virtualOption", meeting_link as "meetingLink", students, status,
            status = 'booked' and on_date + at_time > now() at time zone 'America/Toronto' as "canChange"
          from centre.appointments where account_id = $1 order by on_date desc, at_time desc`, v),
    rows(`select e.class_id as "classId", e.student_id as "studentId", c.title, c.course_id as "courseId", c.teacher, c.room
          from centre.enrolments e join centre.class_info c on c.id = e.class_id where e.active and c.active and e.student_id in (${mine}) order by c.title`, v),
    rows(`select s.id, s.class_id as "classId", s.on_date as date, s.starts, s.ends, coalesce(nullif(s.room, ''), c.room) as room, s.cancelled, s.note
          from centre.sessions s join centre.class_info c on c.id = s.class_id
          where c.active and s.class_id in (${myClasses})
            and s.on_date between (now() at time zone 'America/Toronto')::date - 7 and (now() at time zone 'America/Toronto')::date + 60
          order by s.on_date, s.starts`, v),
    rows(`select id, class_id as "classId", texts, created_at as "createdAt" from centre.announcements
          where not archived and (class_id is null or class_id in (${myClasses})) order by created_at desc limit 50`, v),
    rows(`select a.student_id as "studentId", s.class_id as "classId", s.on_date as date, a.mark
          from centre.attendance a join centre.sessions s on s.id = a.session_id where a.student_id in (${mine}) order by s.on_date desc`, v),
    rows(`select id, student_id as "studentId", class_id as "classId", body, teacher, created_at as "createdAt"
          from centre.shared_notes where student_id in (${mine}) order by created_at desc`, v),
    rows(`select id, student_id as "studentId", class_id as "classId", kind, cents, on_date as date, method, description
          from centre.money_lines where account_id = $1 order by on_date desc, id`, v),
  ]);
  const balanceCents = lines.reduce((sum, l) => sum + (l.kind === 'payment' ? -l.cents : l.cents), 0);
  return { students, registrations, appointments, classes, sessions, announcements, attendance, notes, money: { online: payReady(), balanceCents, lines } } as unknown as FamilyView;
}
