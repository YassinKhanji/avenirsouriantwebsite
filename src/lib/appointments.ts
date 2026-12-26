import {
  type SlotInfo,
  CAPACITY_PER_SLOT,
  generateBaseSlots,
  pad,
} from './appointmentSlots';
import {
  createGoogleCalendarAppointment,
  type CalendarAppointmentParams,
} from './googleCalendar';
import { databaseConfigured, rows, tx, type Db } from '@/server/db';
import { Refusal } from '@/server/http';

export * from './appointmentSlots';

/** How many meetings are booked per date and time. Without a database (a preview) every slot is free. */
async function bookedBetween(from: string, to: string): Promise<Map<string, number>> {
  if (!databaseConfigured()) return new Map();
  const found = await rows<{ date: string; time: string; n: number }>(
    "select on_date as date, at_time as time, count(*) as n from centre.appointments where status = 'booked' and on_date between $1 and $2 group by 1, 2",
    [from, to]
  );
  return new Map(found.map((r) => [`${r.date} ${r.time}`, r.n]));
}

const withCounts = (date: string, booked: Map<string, number>): SlotInfo[] =>
  generateBaseSlots(date).map((slot) => {
    const n = booked.get(`${date} ${slot.time}`) ?? 0;
    return { ...slot, booked: n, available: n < CAPACITY_PER_SLOT, spotsLeft: Math.max(0, CAPACITY_PER_SLOT - n) };
  });

export async function getSlotsForDate(date: string): Promise<SlotInfo[]> {
  return withCounts(date, await bookedBetween(date, date));
}

/** Calendar overview of a month ("2026-10"). */
export async function getMonthAvailability(
  yearMonth: string
): Promise<Record<string, { totalSlots: number; availableSlots: number; isFull: boolean }>> {
  const [y, m] = yearMonth.split('-').map(Number);
  const days = Array.from({ length: new Date(y, m, 0).getDate() }, (_, i) => `${y}-${pad(m)}-${pad(i + 1)}`);
  const booked = await bookedBetween(days[0], days[days.length - 1]);
  return Object.fromEntries(
    days.map((day) => {
      const slots = withCounts(day, booked);
      const availableSlots = slots.filter((s) => s.available).length;
      return [day, { totalSlots: slots.length, availableSlots, isFull: slots.length > 0 && availableSlots === 0 }];
    })
  );
}

/**
 * Synchronous helper: returns configured GOOGLE_MEET_URL fallback if set
 */
export function generateGoogleMeetLink(): string | undefined {
  if (process.env.GOOGLE_MEET_URL) {
    return process.env.GOOGLE_MEET_URL;
  }
  return undefined;
}

/**
 * Asynchronously resolves a real, working Google Meet link:
 * 1. Calls Google Calendar API with conferenceDataVersion=1 to generate an active Meet room
 * 2. Falls back to process.env.GOOGLE_MEET_URL if set
 * 3. Returns undefined if neither is configured (avoiding broken dummy links)
 */
export async function resolveAppointmentMeetingLink(
  params: CalendarAppointmentParams
): Promise<{ meetingLink?: string; calendarEventId?: string }> {
  try {
    const calendarResult = await createGoogleCalendarAppointment(params);
    if (calendarResult.success && calendarResult.meetingLink) {
      return {
        meetingLink: calendarResult.meetingLink,
        calendarEventId: calendarResult.calendarEventId,
      };
    }
  } catch (err) {
    console.warn('[Appointments] Google Calendar appointment creation failed:', err);
  }

  // Fallback to static URL if configured
  if (process.env.GOOGLE_MEET_URL) {
    return { meetingLink: process.env.GOOGLE_MEET_URL };
  }

  return {};
}

/** Refuses a slot that does not exist, has passed or is full. Holds the slot until the transaction ends. */
async function holdSlot(db: Db, date: string, time: string, except?: string): Promise<void> {
  if (!generateBaseSlots(date).some((s) => s.time === time)) throw new Refusal(400, 'no_such_slot');
  await rows('select pg_advisory_xact_lock(hashtext($1))', [`slot:${date} ${time}`], db);
  const [now] = await rows<{ past: boolean; n: number }>(
    `select $1::date + $2::time <= now() at time zone 'America/Toronto' as past,
       (select count(*) from centre.appointments where status = 'booked' and on_date = $1 and at_time = $2 and id is distinct from $3::uuid) as n`,
    [date, time, except ?? null], db);
  if (now.past) throw new Refusal(409, 'slot_passed');
  if (now.n >= CAPACITY_PER_SLOT) throw new Refusal(409, 'slot_full');
}

export interface NewAppointment {
  account: string;
  date: string;
  time: string;
  kind: 'virtual' | 'in-person';
  virtualOption?: 'meet' | 'phone';
  name: string;
  phone: string;
  students: string;
}

/** Books a slot, two at most. Sending the same form again returns the meeting already booked. */
export async function bookSlot(b: NewAppointment): Promise<{ id: string; meetingLink: string | null }> {
  return tx(async (db) => {
    await rows('select pg_advisory_xact_lock(hashtext($1))', [`booking:${b.account}`], db);
    const [again] = await rows<{ id: string; meetingLink: string | null }>(
      `select id, meeting_link as "meetingLink" from centre.appointments where account_id = $1 and on_date = $2 and at_time = $3 and status = 'booked'`,
      [b.account, b.date, b.time], db);
    if (again) return again;
    // asked again under the lock: two tabs at the same moment
    const open = await rows(`select 1 from centre.appointments where account_id = $1 and status = 'booked' and on_date + at_time > now() at time zone 'America/Toronto'`, [b.account], db);
    if (open.length) throw new Refusal(409, 'meeting_exists');
    await holdSlot(db, b.date, b.time);
    const [made] = await rows<{ id: string }>(
      `insert into centre.appointments (account_id, on_date, at_time, kind, virtual_option, contact_name, contact_phone, students)
       values ($1, $2, $3, $4, $5, $6, $7, $8) returning id`,
      [b.account, b.date, b.time, b.kind, b.kind === 'virtual' ? (b.virtualOption ?? 'meet') : null, b.name, b.phone, b.students.slice(0, 500)], db);
    return { id: made.id, meetingLink: null };
  });
}

export async function saveMeetingLink(id: string, link: string | undefined, eventId: string | undefined): Promise<void> {
  await rows('update centre.appointments set meeting_link = $2, calendar_event_id = $3, updated_at = now() where id = $1', [id, link ?? null, eventId ?? null]);
}

export interface ChangedAppointment {
  name: string;
  email: string;
  oldDate: string;
  oldTime: string;
  calendarEventId: string | null;
  meetingLink: string | null;
  language: 'en' | 'fr' | 'ar';
}

/** A family (its own meetings only, `account`) or the office moves or cancels a meeting that has not started. */
export async function changeAppointment(id: string, to: { date: string; time: string } | 'cancel', account?: string): Promise<ChangedAppointment> {
  return tx(async (db) => {
    const [a] = await rows<ChangedAppointment & { open: boolean }>(
      `select p.contact_name as name, c.email, p.on_date as "oldDate", p.at_time as "oldTime", p.calendar_event_id as "calendarEventId", p.meeting_link as "meetingLink", c.language,
         p.status = 'booked' and p.on_date + p.at_time > now() at time zone 'America/Toronto' as open
       from centre.appointments p join centre.accounts c on c.id = p.account_id
       where p.id = $1 and ($2::uuid is null or p.account_id = $2) for update of p`, [id, account ?? null], db);
    if (!a) throw new Refusal(404, 'not_found');
    if (!a.open) throw new Refusal(409, 'closed');
    if (to === 'cancel') {
      await rows("update centre.appointments set status = 'cancelled', updated_at = now() where id = $1", [id], db);
    } else {
      await holdSlot(db, to.date, to.time, id);
      await rows('update centre.appointments set on_date = $2, at_time = $3, updated_at = now() where id = $1', [id, to.date, to.time], db);
    }
    return a;
  });
}
