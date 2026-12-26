import 'server-only';
import { after } from 'next/server';
import { getRecipients } from '@/lib/mailer';
import { rows } from '../db';
import { fault } from '../http';
import { meetingMail } from '../meetings';

type Language = 'en' | 'fr' | 'ar';
type Day = { date: string; starts: string; ends: string };
const UNDO_MS = 10_000; // the screens offer Undo for 7 seconds: what is undone in time is never emailed
const NOW = "now() at time zone 'America/Toronto'";
const ACCOUNT = 'https://www.avenirsouriant.com/family/';

const LOCALE = { en: 'en-CA', fr: 'fr-CA', ar: 'ar-u-nu-latn' };
const colon = (l: Language) => (l === 'fr' ? '\u00a0: ' : ': ');
const when = (l: Language, d: Day) => {
  const day = new Date(`${d.date}T12:00:00Z`).toLocaleDateString(LOCALE[l], { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
  const [from, to] = [d.starts.slice(0, 5), d.ends.slice(0, 5)];
  return l === 'ar' ? `${day}، من ${from} إلى ${to}` : `${day}, ${from}–${to}`; // a dash can swap the hours in right-to-left text
};

const END = {
  en: `Everything is in your account: ${ACCOUNT}\n\nAvenir Souriant`,
  fr: `Tout est dans votre compte : ${ACCOUNT}\n\nAvenir Souriant`,
  ar: `كل التفاصيل في حسابكم: ${ACCOUNT}\n\nالمستقبل الباسم`,
};
const PLACED = {
  en: { subject: 'Place confirmed', line: (who: string, c: string) => `${who} has a place in "${c}".`, first: 'Next class', room: 'Room' },
  fr: { subject: 'Place confirmée', line: (who: string, c: string) => `${who} a une place dans « ${c} ».`, first: 'Prochain cours', room: 'Salle' },
  ar: { subject: 'تم تأكيد المكان', line: (who: string, c: string) => `${who}: تم حجز مكان في «${c}».`, first: 'الدرس القادم', room: 'القاعة' },
};
const CANCELLED = {
  en: { off: 'Class cancelled', on: 'The class is on after all', reason: 'Reason' },
  fr: { off: 'Cours annulé', on: 'Le cours aura bien lieu', reason: 'Raison' },
  ar: { off: 'أُلغي الدرس', on: 'الدرس قائم في موعده', reason: 'السبب' },
};

/** Runs once the answer has gone out and the time to undo is over. The change is saved already: a fault is only logged. */
const later = (run: () => Promise<void>) =>
  after(async () => {
    await new Promise((done) => setTimeout(done, UNDO_MS));
    await run().catch((e) => console.error('Families not told:', fault(e)));
  });

/** "Sam has a place in ...", with the next class day. Call it when a learner is put in or taken out: `told` keeps an undone removal silent. */
export const tellPlaced = (classId: string, studentId: string) =>
  later(async () => {
    const [p] = await rows<{ email: string; language: Language; student: string; title: string; room: string } & Partial<Day>>(
      `with e as (update centre.enrolments set told = active where class_id = $1 and student_id = $2 and told <> active returning *)
       select a.email, a.language, s.full_name as student, c.title, coalesce(nullif(x.room, ''), c.room) as room, x.on_date as date, x.starts, x.ends
       from e join centre.students s on s.id = e.student_id join centre.accounts a on a.id = s.account_id join centre.classes c on c.id = e.class_id
       left join lateral (select * from centre.sessions where class_id = c.id and not cancelled and on_date + starts > ${NOW} and on_date >= e.since order by on_date, starts limit 1) x on true
       where e.active`, [classId, studentId]);
    if (!p) return;
    const t = PLACED[p.language];
    const next = p.date ? `\n${t.first}${colon(p.language)}${when(p.language, p as Day)}${p.room ? `\n${t.room}${colon(p.language)}${p.room}` : ''}` : '';
    await meetingMail({ to: p.email, replyTo: getRecipients().to, subject: `${t.subject}${colon(p.language)}${p.title}`, text: `${t.line(p.student, p.title)}${next}\n\n${END[p.language]}` });
  });

/** A class day to come was cancelled, or is on again after families were told it was not. `told` makes each email go out once. */
export const tellSession = (sessionId: string) =>
  later(async () => {
    const [s] = await rows<Day & { classId: string; title: string; cancelled: boolean; note: string }>(
      `update centre.sessions s set told = s.cancelled from centre.classes c
       where s.id = $1 and c.id = s.class_id and s.told <> s.cancelled and s.on_date + s.starts > ${NOW}
       returning s.class_id as "classId", c.title, s.on_date as date, s.starts, s.ends, s.cancelled, s.note`, [sessionId]);
    if (!s) return;
    const families = await rows<{ email: string; language: Language }>(
      `select distinct a.email, a.language from centre.enrolments e join centre.students x on x.id = e.student_id join centre.accounts a on a.id = x.account_id
       where e.class_id = $1 and e.active and e.since <= $2`, [s.classId, s.date]);
    for (const f of families) {
      const t = CANCELLED[f.language];
      const headline = s.cancelled ? t.off : t.on;
      const reason = s.cancelled && s.note ? `\n${t.reason}${colon(f.language)}${s.note}` : '';
      await meetingMail({ to: f.email, replyTo: getRecipients().to, subject: `${headline}${colon(f.language)}${s.title}`, text: `${headline}${colon(f.language)}${s.title}\n${when(f.language, s)}${reason}\n\n${END[f.language]}` });
    }
  });
