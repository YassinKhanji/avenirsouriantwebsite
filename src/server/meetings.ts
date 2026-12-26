import 'server-only';
import { bookSlot, resolveAppointmentMeetingLink, saveMeetingLink } from '@/lib/appointments';
import { generateICS } from '@/lib/icsGenerator';
import { getRecipients, getTransporter } from '@/lib/mailer';
import { rows } from './db';
import type { Account } from './familyAuth';
import { Refusal, fault, type Input } from './http';
import { date, oneOf, time } from './input';

/** The meeting itself is saved already: an email that fails is only logged. */
export async function meetingMail(message: { to: string; cc?: string; replyTo: string; subject: string; text: string; ics?: string }) {
  const { ics, ...rest } = message;
  try {
    await getTransporter().sendMail({
      from: `"Avenir Souriant" <${process.env.SMTP_USER}>`, ...rest,
      attachments: ics ? [{ filename: 'appointment.ics', content: ics, contentType: 'text/calendar; method=REQUEST' }] : undefined,
    });
  } catch (e) {
    console.error('Meeting email not sent:', fault(e));
  }
}

/** Books one meeting for a family, with its video room, and tells the family and the centre. */
export async function bookMeeting(account: Account, input: Input) {
  if (!account.name || !account.phone) throw new Refusal(409, 'profile_incomplete');
  const [day, at, kind] = [date(input, 'date'), time(input, 'time'), oneOf(input, 'kind', ['virtual', 'in-person'])];
  const virtualOption = kind === 'virtual' ? oneOf(input, 'virtualOption', ['meet', 'phone']) : undefined;
  const open = await rows(
    "select 1 from centre.appointments where account_id = $1 and status = 'booked' and on_date + at_time > now() at time zone 'America/Toronto'", [account.id]);
  if (open.length) throw new Refusal(409, 'meeting_exists'); // one at a time: move it instead
  const students = (await rows<{ n: string }>('select full_name as n from centre.students where account_id = $1 order by created_at', [account.id])).map((s) => s.n).join(', ');
  const booking = await bookSlot({ account: account.id, date: day, time: at, kind, virtualOption, name: account.name, phone: account.phone, students });
  const details = { date: day, time: at, registrantName: account.name, registrantEmail: account.email, registrantPhone: account.phone, studentDetails: students, type: kind, virtualOption };
  let meetingLink: string | undefined;
  if (virtualOption === 'meet') {
    const made = await resolveAppointmentMeetingLink(details);
    meetingLink = made.meetingLink;
    await saveMeetingLink(booking.id, meetingLink, made.calendarEventId);
  }
  const ics = generateICS({ ...details, meetingLink });
  const { to, cc } = getRecipients();
  const words = `${day}, ${at}\n${account.name}${meetingLink ? `\n${meetingLink}` : ''}`;
  await Promise.all([
    meetingMail({ to, cc, replyTo: account.email, subject: `Meeting booked — ${account.name}`, text: `${words}\n${account.email}, ${account.phone}\n${kind}${virtualOption ? ` (${virtualOption})` : ''}\n${students}`, ics }),
    meetingMail({ to: account.email, replyTo: to, subject: { en: 'Your meeting with Avenir Souriant', fr: 'Votre rencontre avec Avenir Souriant', ar: 'موعدكم مع المستقبل الباسم' }[account.language], text: words, ics }),
  ]);
  return { id: booking.id, meetingLink: meetingLink ?? null };
}
