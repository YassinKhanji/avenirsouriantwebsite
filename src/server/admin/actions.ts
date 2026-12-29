import 'server-only';
import { changeAppointment } from '@/lib/appointments';
import { changeGoogleCalendarAppointment } from '@/lib/googleCalendar';
import { rows, tx, type Db } from '../db';
import type { Account } from '../familyAuth';
import { familyView, type Texts } from '../familyView';
import { Refusal, type Input } from '../http';
import { born, date, email, flag, id, longText, maybe, oneOf, text, time, whole } from '../input';
import { bookMeeting, tellMeetingChanged } from '../meetings';
import { accountFor, studentFor } from '../registrations';
import { audit, type Role, type Staff } from './auth';
import { endInvite, invite, invites } from './join';
import { tellPlaced, tellSession } from './tell';

const OFFICE: Role[] = ['owner', 'office'];
const ALL: Role[] = ['owner', 'office', 'teacher'];
const OWNER: Role[] = ['owner'];
const TODAY = "(now() at time zone 'America/Toronto')::date";

/** `write` actions leave a line in the audit log: who, what, which record, which fields. Never the contents. */
const read = <T>(roles: Role[], run: (staff: Staff, i: Input) => Promise<T>) => ({ roles, write: false, run });
const write = <T>(roles: Role[], run: (staff: Staff, i: Input) => Promise<T>) => ({ roles, write: true, run });

const mustExist = (found: unknown[]) => {
  if (!found.length) throw new Refusal(404, 'not_found');
};
/** A teacher reaches only the classes they teach. */
async function mustTeach(staff: Staff, classId: string, db?: Db) {
  const [c] = await rows<{ teacher_id: number | null }>('select teacher_id from centre.classes where id = $1', [classId], db);
  if (!c || (staff.role === 'teacher' && c.teacher_id !== staff.id)) throw new Refusal(404, 'not_found');
}
/** Changes only the fields that were sent. Column names come from this file, never from the request. */
async function patch(table: string, key: string | number, fields: Record<string, unknown>, db?: Db) {
  const sent = Object.entries(fields).filter(([, v]) => v !== undefined);
  if (!sent.length) throw new Refusal(400, 'invalid');
  const columns = sent.map(([k], n) => `${k} = $${n + 2}`).join(', ');
  mustExist(await rows(`update centre.${table} set ${columns} where id = $1 returning id`, [key, ...sent.map(([, v]) => v)], db));
}

export type Registration = {
  id: string; source: 'website' | 'learn-arabic' | 'staff'; accountId: string | null; studentId: string | null; studentName: string | null; dateOfBirth: string | null;
  contactName: string; contactEmail: string; contactPhone: string; language: string; courseId: string; courseTitle: string; answers: Record<string, string>;
  status: 'new' | 'contacted' | 'waitlist' | 'placed' | 'declined' | 'withdrawn'; staffNote: string; createdAt: string;
};
export const REGISTRATIONS = `select r.id, r.source, r.account_id as "accountId", r.student_id as "studentId", s.full_name as "studentName", s.date_of_birth as "dateOfBirth",
  coalesce(nullif(f.name, ''), r.contact_name) as "contactName", coalesce(f.email, r.contact_email) as "contactEmail", coalesce(nullif(f.phone, ''), r.contact_phone) as "contactPhone", r.language, r.course_id as "courseId", r.course_title as "courseTitle",
  r.answers, r.status, r.staff_note as "staffNote", r.created_at as "createdAt"
  from centre.registrations r left join centre.students s on s.id = r.student_id left join centre.accounts f on f.id = r.account_id`; // the family's details of today

export type Meeting = {
  id: string; accountId: string; date: string; time: string; kind: 'virtual' | 'in-person'; virtualOption: 'meet' | 'phone' | null; meetingLink: string | null;
  contactName: string; contactPhone: string; contactEmail: string; students: string; status: 'booked' | 'cancelled' | 'done' | 'missed';
};
const MEETINGS = `select p.id, p.account_id as "accountId", p.on_date as date, p.at_time as time, p.kind, p.virtual_option as "virtualOption", p.meeting_link as "meetingLink",
  coalesce(nullif(a.name, ''), p.contact_name) as "contactName", coalesce(nullif(a.phone, ''), p.contact_phone) as "contactPhone", a.email as "contactEmail", p.students, p.status
  from centre.appointments p join centre.accounts a on a.id = p.account_id`;

export type ClassSession = {
  id: string; classId: string; title: string; teacher: string | null; date: string; starts: string; ends: string; room: string; cancelled: boolean; note: string; enrolled: number; marked: number;
};
const SESSIONS = `select s.id, s.class_id as "classId", c.title, t.name as teacher, s.on_date as date, s.starts, s.ends, coalesce(nullif(s.room, ''), c.room) as room, s.cancelled, s.note,
  (select count(*) from centre.enrolments e where e.class_id = c.id and e.active and e.since <= s.on_date) as enrolled,
  (select count(*) from centre.attendance a join centre.enrolments e on e.class_id = c.id and e.student_id = a.student_id and e.active and e.since <= s.on_date where a.session_id = s.id) as marked
  from centre.sessions s join centre.classes c on c.id = s.class_id left join centre.staff t on t.id = c.teacher_id`;

export type ClassRow = { id: string; courseId: string; title: string; teacherId: number | null; teacher: string | null; room: string; capacity: number | null; priceCents: number | null; active: boolean; enrolled: number };
const CLASSES = `select c.id, c.course_id as "courseId", c.title, c.teacher_id as "teacherId", t.name as teacher, c.room, c.capacity, c.price_cents as "priceCents", c.active,
  (select count(*) from centre.enrolments e where e.class_id = c.id and e.active) as enrolled from centre.classes c left join centre.staff t on t.id = c.teacher_id`;

export type Mark = 'present' | 'late' | 'absent' | 'excused';
export type Note = { id: string; studentId: string; studentName: string; classId: string | null; body: string; shared: boolean; author: string; createdAt: string };
const NOTES = `select n.id, n.student_id as "studentId", s.full_name as "studentName", n.class_id as "classId", n.body, n.shared, w.name as author, n.created_at as "createdAt"
  from centre.notes n join centre.students s on s.id = n.student_id join centre.staff w on w.id = n.written_by`;

const BALANCE = "coalesce((select sum(case kind when 'payment' then -cents else cents end) from centre.money_lines m where m.account_id = a.id), 0)::int";
const ROLES = ['owner', 'office', 'teacher'] as const;
const LANGUAGES = ['en', 'fr', 'ar'] as const;
/** The teacher's own id, or null for the office: the queries below then show everything. */
const mine = (staff: Staff) => (staff.role === 'teacher' ? staff.id : null);

/** Puts a student in a class, unless it is full or closed. They count from today, or from `since`; coming back starts anew. */
async function enrol(db: Db, classId: string, studentId: string, since: string | null = null) {
  const [c] = await rows<{ capacity: number | null; active: boolean }>('select capacity, active from centre.classes where id = $1 for update', [classId], db);
  if (!c || !c.active) throw new Refusal(404, 'not_found');
  mustExist(await rows('select 1 from centre.students where id = $1 and deleted_at is null', [studentId], db));
  const [others] = await rows<{ n: number }>('select count(*) as n from centre.enrolments where class_id = $1 and active and student_id <> $2', [classId, studentId], db);
  if (c.capacity !== null && others.n >= c.capacity) throw new Refusal(409, 'class_full');
  await rows(
    `insert into centre.enrolments as e (class_id, student_id, since) values ($1, $2, coalesce($3::date, ${TODAY})) on conflict (class_id, student_id)
     do update set active = true, since = case when e.active and $3::date is null then e.since else excluded.since end`, [classId, studentId, since], db);
}

export const actions = {
  // ---- Home ----
  overview: read(ALL, async (staff) => {
    const office = staff.role !== 'teacher';
    const [sessionsToday, attendanceMissing, meetings, [counts], next, received] = await Promise.all([
      rows<ClassSession>(`${SESSIONS} where c.active and s.on_date = ${TODAY} and ($1::bigint is null or c.teacher_id = $1) order by s.starts`, [mine(staff)]),
      // Classes of the last 30 days with students still not marked
      rows<ClassSession>(
        `select * from (${SESSIONS} where c.active and not s.cancelled and s.on_date between ${TODAY} - 30 and ${TODAY} - 1 and ($1::bigint is null or c.teacher_id = $1)) q
         where q.marked < q.enrolled order by q.date desc`, [mine(staff)]),
      office ? rows<Meeting>(`${MEETINGS} where p.status = 'booked' and p.on_date between ${TODAY} and ${TODAY} + 7 order by p.on_date, p.at_time`) : [],
      office
        ? rows<{ newRegistrations: number; students: number; owedCents: number; owing: number; classes: number; here: number; marked: number }>(
            `select (select count(*) from centre.registrations where status = 'new') as "newRegistrations",
               (select count(distinct student_id) from centre.enrolments e join centre.classes c on c.id = e.class_id where e.active and c.active) as students,
               (select coalesce(sum(b), 0)::bigint from (select ${BALANCE} as b from centre.accounts a where a.deleted_at is null) q where b > 0) as "owedCents",
               (select count(*) from (select ${BALANCE} as b from centre.accounts a where a.deleted_at is null) q where b > 0) as owing,
               (select count(*) from centre.classes where active) as classes, m.here, m.marked
             from (select count(*) filter (where a.mark in ('present', 'late')) as here, count(*) as marked from centre.attendance a join centre.sessions s on s.id = a.session_id
               where not s.cancelled and s.on_date between date_trunc('month', ${TODAY})::date and ${TODAY}) m`)
        : [null],
      rows<ClassSession>(`${SESSIONS} where c.active and not s.cancelled and s.on_date between ${TODAY} and ${TODAY} + 7 and ($1::bigint is null or c.teacher_id = $1) order by s.on_date, s.starts`, [mine(staff)]),
      // What families paid in each of the last six months, this one included
      office
        ? rows<{ month: string; cents: number }>(
            `select to_char(d, 'YYYY-MM') as month, coalesce((select sum(m.cents) from centre.money m where m.kind = 'payment' and not m.voided and m.on_date >= d and m.on_date < d + interval '1 month'), 0)::int as cents
             from generate_series(date_trunc('month', ${TODAY}) - interval '5 months', date_trunc('month', ${TODAY}), interval '1 month') d order by d`)
        : [],
    ]);
    return { sessionsToday, attendanceMissing, meetings, counts, next, received };
  }),

  // ---- Registrations ----
  'registrations.list': read(OFFICE, (_s, i) =>
    rows<Registration>(`${REGISTRATIONS} where ($1::text is null or r.status = $1) order by r.created_at desc limit 500`,
      [maybe(i, 'status', () => oneOf(i, 'status', ['new', 'contacted', 'waitlist', 'placed', 'declined', 'withdrawn'])) ?? null])),
  /** Types in a paper form (kind=registration of /api/admin/paper/). The family gets no email until the student is placed. */
  'registrations.add': write(OFFICE, async (_s, i) => {
    const who = { email: email(i), name: text(i, 'contactName', 120), phone: text(i, 'contactPhone', 40), language: oneOf(i, 'language', ['en', 'fr', 'ar']) };
    const self = maybe(i, 'self', () => flag(i, 'self')) ?? false;
    const student = self ? who.name : text(i, 'studentName', 120), birth = born(i), gender = oneOf(i, 'gender', ['female', 'male']);
    const answers = {
      relationship: self ? 'Does not apply' : text(i, 'relationship', 80, true), gender: gender === 'female' ? 'Female' : 'Male',
      education: text(i, 'education', 120, true), payment: text(i, 'payment', 80, true),
    };
    return tx(async (db) => {
      const account = await accountFor(db, who);
      const studentId = await studentFor(db, account, student, birth, gender, self);
      const [made] = await rows<{ id: string }>(
        `insert into centre.registrations (source, account_id, student_id, contact_name, contact_email, contact_phone, language, course_id, course_title, answers)
         values ('staff', $1, $2, $3, $4, $5, $6, $7, $8, $9) returning id`,
        [account, studentId, who.name, who.email, who.phone, who.language, text(i, 'courseId', 80, true), text(i, 'courseTitle', 300), JSON.stringify(answers)], db);
      return { id: made.id };
    });
  }),
  /** "placed" is reached only through registrations.place. */
  'registrations.update': write(OFFICE, async (_s, i) => {
    // someone in a class stays "placed" until taken out of it: a colleague's older screen cannot undo that
    if (i.status !== undefined && (await rows(
      `select 1 from centre.registrations r join centre.enrolments e on e.student_id = r.student_id and e.active where r.id = $1 and r.status = 'placed'`, [id(i)])).length) throw new Refusal(409, 'closed');
    await patch('registrations', id(i), {
      status: maybe(i, 'status', () => oneOf(i, 'status', ['new', 'contacted', 'waitlist', 'declined', 'withdrawn'])),
      staff_note: maybe(i, 'staffNote', () => longText(i, 'staffNote', 2000, true)),
      updated_at: new Date(),
    });
  }),
  /** Accepts a registration into a class. A request without a student (from /learn-arabic) needs `studentName`, and `email` when it left only a phone. The family gets an email. */
  'registrations.place': write(OFFICE, async (_s, i) => {
    const placed = await tx(async (db) => {
      const [r] = await rows<Registration>(`${REGISTRATIONS} where r.id = $1 for update of r`, [id(i)], db);
      if (!r) throw new Refusal(404, 'not_found');
      const accountId = r.accountId ?? (await accountFor(db, { email: email(i), name: r.contactName, phone: r.contactPhone, language: r.language }));
      const studentId = r.studentId ?? (await studentFor(db, accountId, text(i, 'studentName', 120), i.dateOfBirth ? born(i) : null));
      await enrol(db, id(i, 'classId'), studentId, maybe(i, 'since', () => date(i, 'since')) ?? null);
      await rows("update centre.registrations set status = 'placed', account_id = $2, student_id = $3, updated_at = now() where id = $1", [r.id, accountId, studentId], db);
      return { accountId, studentId };
    });
    tellPlaced(id(i, 'classId'), placed.studentId);
    return placed;
  }),

  // ---- Meetings ----
  'meetings.list': read(OFFICE, (_s, i) => rows<Meeting>(`${MEETINGS} where p.on_date between $1 and $2 order by p.on_date, p.at_time`, [date(i, 'from'), date(i, 'to')])),
  'meetings.mark': write(OFFICE, async (_s, i) => {
    mustExist(await rows("update centre.appointments set status = $2, updated_at = now() where id = $1 and status <> 'cancelled' returning id", [id(i), oneOf(i, 'status', ['done', 'missed', 'booked'])]));
  }),
  /** Books for a family. Two emails go out, as when the family books. */
  'meetings.book': write(OFFICE, async (_s, i) => {
    const [family] = await rows<Account>('select id, email, name, phone, language from centre.accounts where id = $1 and deleted_at is null', [id(i, 'accountId')]);
    if (!family) throw new Refusal(404, 'not_found');
    return bookMeeting(family, i);
  }),
  'meetings.change': write(OFFICE, async (_s, i) => {
    const to = oneOf(i, 'to', ['move', 'cancel']) === 'cancel' ? 'cancel' : { date: date(i, 'date'), time: time(i, 'time') };
    const was = await changeAppointment(id(i), to);
    if (was.calendarEventId) await changeGoogleCalendarAppointment(was.calendarEventId, to);
    await tellMeetingChanged(was, to);
  }),

  // ---- Families and students ----
  'families.list': read(OFFICE, (_s, i) =>
    rows<{ id: string; name: string; email: string; phone: string; language: string; disabled: boolean; students: string[]; balanceCents: number }>(
      `select a.id, a.name, a.email, a.phone, a.language, a.disabled, ${BALANCE} as "balanceCents",
         coalesce((select array_agg(full_name order by created_at) from centre.students s where s.account_id = a.id and s.deleted_at is null), '{}') as students
       from centre.accounts a
       where a.deleted_at is null and ($1 = '' or strpos(lower(a.name || ' ' || a.email || ' ' || a.phone), lower($1)) > 0
         or exists (select 1 from centre.students s where s.account_id = a.id and strpos(lower(s.full_name), lower($1)) > 0))
       order by a.name, a.email limit 500`, [text(i, 'search', 120, true)])),
  'families.get': read(OFFICE, async (_s, i) => {
    const key = id(i);
    const [family] = await rows<{ id: string; name: string; email: string; phone: string; language: string; disabled: boolean; lastSignInAt: string | null }>(
      'select id, name, email, phone, language, disabled, last_sign_in_at as "lastSignInAt" from centre.accounts where id = $1 and deleted_at is null', [key]);
    if (!family) throw new Refusal(404, 'not_found');
    const [view, registrations, notes] = await Promise.all([
      familyView(key),
      rows<Registration>(`${REGISTRATIONS} where r.account_id = $1 order by r.created_at desc`, [key]),
      rows<Note>(`${NOTES} where s.account_id = $1 order by n.created_at desc`, [key]),
    ]);
    return { family, ...view, registrations, notes };
  }),
  'families.save': write(OFFICE, async (_s, i) => {
    if (i.id === undefined) {
      const [made] = await rows<{ id: string }>('insert into centre.accounts (email, name, phone, language) values ($1, $2, $3, $4) on conflict (email) do nothing returning id',
        [email(i), text(i, 'name', 120), text(i, 'phone', 40, true), oneOf(i, 'language', LANGUAGES)]);
      if (!made) throw new Refusal(409, 'email_taken');
      return { id: made.id };
    }
    const key = id(i);
    const address = maybe(i, 'email', () => email(i));
    const disabled = maybe(i, 'disabled', () => flag(i, 'disabled'));
    if (address && (await rows('select 1 from centre.accounts where email = $1 and id <> $2', [address, key])).length) throw new Refusal(409, 'email_taken');
    const [before] = await rows<{ email: string }>('select email from centre.accounts where id = $1 and deleted_at is null', [key]);
    if (!before) throw new Refusal(404, 'not_found');
    const moved = address !== undefined && address !== before.email;
    await patch('accounts', key, {
      email: address,
      name: maybe(i, 'name', () => text(i, 'name', 120)),
      phone: maybe(i, 'phone', () => text(i, 'phone', 40, true)),
      language: maybe(i, 'language', () => oneOf(i, 'language', LANGUAGES)),
      disabled,
      google_sub: moved ? null : undefined,
    });
    // Whoever held the old address, or a closed account, is signed out at once.
    if (moved || disabled) await rows('delete from centre.account_sessions where account_id = $1', [key]);
    return { id: key };
  }),
  /** For good. A meeting still to come is cancelled first, and the family told, as when anyone cancels it. Amounts stay, without a name. */
  'families.delete': write(OFFICE, async (_s, i) => {
    const key = id(i);
    for (const m of await rows<{ id: string }>("select id from centre.appointments where account_id = $1 and status = 'booked' and on_date + at_time > now() at time zone 'America/Toronto'", [key])) {
      const was = await changeAppointment(m.id, 'cancel');
      if (was.calendarEventId) await changeGoogleCalendarAppointment(was.calendarEventId, 'cancel');
      await tellMeetingChanged(was, 'cancel');
    }
    const [r] = await rows<{ done: boolean }>('select centre.delete_family($1) as done', [key]);
    if (!r.done) throw new Refusal(404, 'not_found');
  }),
  'students.delete': write(OFFICE, async (_s, i) => {
    const [r] = await rows<{ done: boolean }>('select centre.delete_student($1) as done', [id(i)]);
    if (!r.done) throw new Refusal(404, 'not_found');
  }),
  'students.save': write(OFFICE, async (_s, i) => {
    if (i.id === undefined) {
      const accountId = id(i, 'accountId');
      mustExist(await rows('select 1 from centre.accounts where id = $1 and deleted_at is null', [accountId]));
      return { id: await tx((db) => studentFor(db, accountId, text(i, 'fullName', 120), i.dateOfBirth ? born(i) : null)) };
    }
    mustExist(await rows('select 1 from centre.students where id = $1 and deleted_at is null', [id(i)]));
    await patch('students', id(i), {
      full_name: maybe(i, 'fullName', () => text(i, 'fullName', 120)),
      date_of_birth: maybe(i, 'dateOfBirth', () => (i.dateOfBirth ? born(i) : null)),
      gender: maybe(i, 'gender', () => oneOf(i, 'gender', ['female', 'male'])),
    });
    return { id: id(i) };
  }),

  // ---- Classes, sessions, enrolment ----
  'classes.list': read(ALL, async (staff) => {
    const found = await rows<ClassRow>(`${CLASSES} where $1::bigint is null or c.teacher_id = $1 order by c.active desc, c.title`, [mine(staff)]);
    return staff.role === 'teacher' ? found.map((c) => ({ ...c, priceCents: null })) : found;
  }),
  'classes.get': read(ALL, async (staff, i) => {
    const key = id(i);
    await mustTeach(staff, key);
    const [[info], sessions, students, attendance, notes] = await Promise.all([
      rows<ClassRow>(`${CLASSES} where c.id = $1`, [key]),
      rows<ClassSession>(`${SESSIONS} where s.class_id = $1 order by s.on_date, s.starts`, [key]),
      rows<{ id: string; fullName: string; dateOfBirth: string | null; active: boolean; since: string }>(
        `select s.id, s.full_name as "fullName", s.date_of_birth as "dateOfBirth", e.active, e.since
         from centre.enrolments e join centre.students s on s.id = e.student_id where e.class_id = $1 order by s.full_name`, [key]),
      rows<{ sessionId: string; studentId: string; mark: Mark }>(
        `select a.session_id as "sessionId", a.student_id as "studentId", a.mark
         from centre.attendance a join centre.sessions s on s.id = a.session_id where s.class_id = $1`, [key]),
      rows<Note>(`${NOTES} where n.class_id = $1 order by n.created_at desc`, [key]),
    ]);
    // A teacher sees names only: no birth dates, no prices.
    const plain = staff.role === 'teacher';
    return {
      ...info, priceCents: plain ? null : info.priceCents, sessions, attendance, notes,
      students: plain ? students.map((s) => ({ ...s, dateOfBirth: null })) : students,
    };
  }),
  'classes.save': write(OFFICE, async (_s, i) => {
    const fields = {
      title: maybe(i, 'title', () => text(i, 'title', 160)),
      course_id: maybe(i, 'courseId', () => text(i, 'courseId', 80, true)),
      teacher_id: maybe(i, 'teacherId', () => (i.teacherId === null ? null : whole(i, 'teacherId', 1, 1e9))),
      room: maybe(i, 'room', () => text(i, 'room', 80, true)),
      capacity: maybe(i, 'capacity', () => (i.capacity === null ? null : whole(i, 'capacity', 1, 1000))),
      price_cents: maybe(i, 'priceCents', () => (i.priceCents === null ? null : whole(i, 'priceCents', 1, 1_000_000))),
      active: maybe(i, 'active', () => flag(i, 'active')),
    };
    if (i.id !== undefined) {
      await tx(async (db) => {
        await patch('classes', id(i), fields, db);
        // a new price counts from today on: a class day with marks keeps the price it had
        if (fields.price_cents !== undefined) await rows(
          `update centre.sessions s set price_cents = $2 where class_id = $1 and on_date >= ${TODAY} and not exists (select 1 from centre.attendance where session_id = s.id)`, [id(i), fields.price_cents], db);
      });
      return { id: id(i) };
    }
    const [made] = await rows<{ id: string }>('insert into centre.classes (title, course_id, teacher_id, room, capacity, price_cents) values ($1, $2, $3, $4, $5, $6) returning id',
      [text(i, 'title', 160), fields.course_id ?? '', fields.teacher_id ?? null, fields.room ?? '', fields.capacity ?? null, fields.price_cents ?? null]);
    return { id: made.id };
  }),
  /** Writes the class days between two dates, e.g. every Sunday: weekdays [0] (0 Sunday to 6 Saturday). Days already there stay. */
  'sessions.add': write(OFFICE, async (_s, i) => {
    const days = i.weekdays;
    if (!Array.isArray(days) || !days.length || days.some((d) => !Number.isInteger(d) || d < 0 || d > 6)) throw new Refusal(400, 'invalid:weekdays');
    const [from, to, starts, ends] = [date(i, 'from'), date(i, 'to'), time(i, 'starts'), time(i, 'ends')];
    if (ends <= starts) throw new Refusal(400, 'invalid:ends');
    if (to < from || Date.parse(to) - Date.parse(from) > 400 * 86_400_000) throw new Refusal(400, 'invalid:to');
    const made = await rows(
      `insert into centre.sessions (class_id, on_date, starts, ends, room, price_cents)
       select $1, d::date, $4, $5, $6, (select price_cents from centre.classes where id = $1) from generate_series($2::date, $3::date, interval '1 day') d where extract(dow from d) = any($7::int[])
       on conflict (class_id, on_date, starts) do nothing returning id`, [id(i, 'classId'), from, to, starts, ends, text(i, 'room', 80, true), days]);
    return { added: made.length };
  }),
  'sessions.update': write(ALL, async (staff, i) => {
    const [s] = await rows<{ class_id: string }>('select class_id from centre.sessions where id = $1', [id(i)]);
    if (!s) throw new Refusal(404, 'not_found');
    await mustTeach(staff, s.class_id);
    if (staff.role === 'teacher' && ['date', 'starts', 'ends', 'room'].some((f) => i[f] !== undefined)) throw new Refusal(403, 'not_allowed'); // cancels, and says why
    await patch('sessions', id(i), {
      on_date: maybe(i, 'date', () => date(i, 'date')),
      starts: maybe(i, 'starts', () => time(i, 'starts')),
      ends: maybe(i, 'ends', () => time(i, 'ends')),
      room: maybe(i, 'room', () => text(i, 'room', 80, true)),
      cancelled: maybe(i, 'cancelled', () => flag(i, 'cancelled')),
      note: maybe(i, 'note', () => text(i, 'note', 300, true)),
    });
    if (i.cancelled !== undefined) tellSession(id(i));
  }),
  'enrolments.set': write(OFFICE, async (_s, i) => {
    const [classId, studentId] = [id(i, 'classId'), id(i, 'studentId')];
    await tx(async (db) => {
      if (flag(i, 'active')) await enrol(db, classId, studentId, maybe(i, 'since', () => date(i, 'since')) ?? null);
      else mustExist(await rows('update centre.enrolments set active = false where class_id = $1 and student_id = $2 returning student_id', [classId, studentId], db));
    });
    tellPlaced(classId, studentId);
  }),

  // ---- Attendance and notes ----
  'attendance.save': write(ALL, (staff, i) =>
    tx(async (db) => {
      const key = id(i, 'sessionId');
      const [s] = await rows<{ class_id: string; cancelled: boolean; future: boolean }>(
        `select class_id, cancelled, on_date > ${TODAY} as future from centre.sessions where id = $1`, [key], db);
      if (!s) throw new Refusal(404, 'not_found');
      await mustTeach(staff, s.class_id, db);
      if (s.cancelled || s.future) throw new Refusal(409, 'closed');
      if (!Array.isArray(i.marks) || !i.marks.length || i.marks.length > 200) throw new Refusal(400, 'invalid:marks');
      for (const m of i.marks as Input[]) {
        if (!m || typeof m !== 'object') throw new Refusal(400, 'invalid:marks');
        // "Here" that nobody touched never replaces what a colleague has saved meanwhile.
        if (m.untouched === true && (await rows('select 1 from centre.attendance where session_id = $1 and student_id = $2', [key, id(m, 'studentId')], db)).length) continue;
        mustExist(await rows(
          // Owed when present: the price of that class day, the same for everyone.
          `insert into centre.attendance (session_id, student_id, mark, marked_by, cents)
           select $1, e.student_id, $3, $4, case when $3 in ('present', 'late') then coalesce((select price_cents from centre.sessions where id = $1), 0) else 0 end
           from centre.enrolments e join centre.classes c on c.id = e.class_id join centre.students s on s.id = e.student_id
           -- not for a day before they joined, unless a mark already there is being corrected
           where e.class_id = $5 and e.student_id = $2 and (e.since <= (select on_date from centre.sessions where id = $1)
             or exists (select 1 from centre.attendance where session_id = $1 and student_id = $2))
           on conflict (session_id, student_id) do update set mark = excluded.mark,
             -- here to late keeps the amount already counted
             cents = case when attendance.cents > 0 and excluded.cents > 0 then attendance.cents else excluded.cents end, marked_by = excluded.marked_by, marked_at = now() returning student_id`,
          [key, id(m, 'studentId'), oneOf(m, 'mark', ['present', 'late', 'absent', 'excused']), staff.id, s.class_id], db));
      }
    })),
  'notes.add': write(ALL, async (staff, i) => {
    const [classId, studentId] = [id(i, 'classId'), id(i, 'studentId')];
    await mustTeach(staff, classId);
    const [n] = await rows<{ id: string }>(
      `insert into centre.notes (student_id, class_id, body, shared, written_by)
       select student_id, class_id, $3, $4, $5 from centre.enrolments where class_id = $1 and student_id = $2 returning id`,
      [classId, studentId, longText(i, 'body', 2000), flag(i, 'shared'), staff.id]);
    if (!n) throw new Refusal(404, 'not_found');
    return { id: n.id };
  }),
  /** Shows a note to the family, or takes it back. A teacher changes only their own. */
  'notes.share': write(ALL, async (staff, i) => {
    mustExist(await rows('update centre.notes set shared = $2 where id = $1 and ($3::bigint is null or written_by = $3) returning id', [id(i), flag(i, 'shared'), mine(staff)]));
  }),

  // ---- Announcements ----
  'announcements.list': read(ALL, (staff) =>
    rows<{ id: string; classId: string | null; classTitle: string | null; texts: Texts; archived: boolean; author: string; createdAt: string }>(
      `select n.id, n.class_id as "classId", c.title as "classTitle", n.texts, n.archived, w.name as author, n.created_at as "createdAt"
       from centre.announcements n join centre.staff w on w.id = n.written_by left join centre.classes c on c.id = n.class_id
       where $1::bigint is null or n.class_id is null or c.teacher_id = $1 order by n.created_at desc limit 200`, [mine(staff)])),
  /** Without `classId` it goes to every family. */
  'announcements.add': write(OFFICE, async (staff, i) => {
    const texts: Texts = {};
    const given = (i.texts ?? {}) as Record<string, unknown>;
    for (const l of LANGUAGES) {
      if (given[l] == null) continue;
      const t = given[l] as Input;
      if (typeof t !== 'object') throw new Refusal(400, 'invalid:texts');
      texts[l] = { title: text(t, 'title', 160), body: longText(t, 'body', 4000) };
    }
    if (!Object.keys(texts).length) throw new Refusal(400, 'invalid:texts');
    const [n] = await rows<{ id: string }>('insert into centre.announcements (class_id, texts, written_by) values ($1, $2, $3) returning id',
      [i.classId == null ? null : id(i, 'classId'), JSON.stringify(texts), staff.id]);
    return { id: n.id };
  }),
  'announcements.archive': write(OFFICE, async (_s, i) => {
    mustExist(await rows('update centre.announcements set archived = $2 where id = $1 returning id', [id(i), flag(i, 'archived')]));
  }),

  // ---- Money: cash and e-Transfer, entered by the office ----
  'money.add': write(OFFICE, async (staff, i) => {
    const kind = oneOf(i, 'kind', ['charge', 'payment']);
    const accountId = id(i, 'accountId');
    const studentId = i.studentId == null ? null : id(i, 'studentId');
    if (studentId) mustExist(await rows('select 1 from centre.students where id = $1 and account_id = $2', [studentId, accountId]));
    const [m] = await rows<{ id: string }>(
      'insert into centre.money (account_id, student_id, kind, cents, on_date, method, description, entered_by) values ($1, $2, $3, $4, $5, $6, $7, $8) returning id',
      [accountId, studentId, kind, whole(i, 'cents', 1, 10_000_000), date(i, 'date'), kind === 'payment' ? oneOf(i, 'method', ['cash', 'e-transfer', 'other']) : null, text(i, 'description', 200, true), staff.id]);
    return { id: m.id };
  }),
  'money.void': write(OFFICE, async (_s, i) => {
    mustExist(await rows('update centre.money set voided = $2 where id = $1 returning id', [id(i), flag(i, 'voided')]));
  }),

  // ---- Staff and the log ----
  'staff.names': read(OFFICE, () => rows<{ id: number; name: string; role: Role }>('select id, name, role from centre.staff where active order by name')),
  'staff.list': read(OWNER, () =>
    rows<{ id: number; email: string; name: string; role: Role; active: boolean; authenticator: boolean; lastSignInAt: string | null }>(
      `select s.id, s.email, s.name, s.role, s.active, t.confirmed_at is not null as authenticator, s.last_sign_in_at as "lastSignInAt"
       from centre.staff s left join centre.staff_totp t on t.staff_id = s.id where not s.pending order by s.active desc, s.name`)),
  'staff.invites': read(OWNER, invites),
  /** A new invitation link for that role; the one before it stops working. Its secret is shown this once. */
  'staff.invite': write(OWNER, (staff, i) => invite(staff.id, oneOf(i, 'role', ['office', 'teacher']))),
  'staff.inviteEnd': write(OWNER, (_staff, i) => endInvite(oneOf(i, 'role', ['office', 'teacher']))),
  'staff.save': write(OWNER, async (staff, i) => {
    if (i.id === undefined) {
      const [s] = await rows<{ id: number }>(`insert into centre.staff as s (email, name, role) values ($1, $2, $3)
         on conflict (email) do update set name = $2, role = $3, active = true, pending = false where s.pending returning id`,
        [email(i), text(i, 'name', 120), oneOf(i, 'role', ROLES)]);
      if (!s) throw new Refusal(409, 'email_taken');
      return { id: s.id };
    }
    const key = whole(i, 'id', 1, 1e9);
    if (key === staff.id && (i.active !== undefined || i.role !== undefined)) throw new Refusal(409, 'yourself'); // an owner cannot lock themself out
    await patch('staff', key, {
      name: maybe(i, 'name', () => text(i, 'name', 120)),
      role: maybe(i, 'role', () => oneOf(i, 'role', ROLES)),
      active: maybe(i, 'active', () => flag(i, 'active')),
    });
    if (i.active === false) await rows('delete from centre.staff_sessions where staff_id = $1', [key]);
    return { id: key };
  }),
  /** A lost phone: the person is signed out everywhere and sets up the authenticator app again at the next visit. */
  'staff.resetAuthenticator': write(OWNER, async (staff, i) => {
    const key = whole(i, 'id', 1, 1e9);
    if (key === staff.id) throw new Refusal(409, 'yourself');
    await rows('delete from centre.staff_sessions where staff_id = $1', [key]);
    await rows('delete from centre.staff_totp where staff_id = $1', [key]);
  }),
  'audit.list': read(OWNER, (_s, i) =>
    rows<{ id: number; at: string; staff: string | null; action: string; detail: Record<string, unknown> }>(
      `select l.id, l.at, s.name as staff, l.action, l.detail from centre.audit_log l left join centre.staff s on s.id = l.staff_id
       where $1::bigint is null or l.id < $1 order by l.id desc limit 100`, [maybe(i, 'before', () => whole(i, 'before', 1, 2 ** 52)) ?? null])),
};

export type AdminActions = typeof actions;

export async function act(staff: Staff, name: string, i: Input): Promise<unknown> {
  if (!Object.hasOwn(actions, name)) throw new Refusal(404, 'not_found');
  const action = actions[name as keyof AdminActions];
  if (!action.roles.includes(staff.role)) throw new Refusal(403, 'not_allowed');
  const out = await action.run(staff, i);
  if (action.write) {
    const all = Object.entries({ ...i, ...(out && typeof out === 'object' ? out : {}) });
    const ids = Object.fromEntries(all.filter(([k, v]) => (k === 'id' || k.endsWith('Id')) && ['string', 'number'].includes(typeof v)));
    await audit(undefined, staff.id, name, { ...ids, fields: Object.keys(i) });
  }
  return out ?? null;
}
