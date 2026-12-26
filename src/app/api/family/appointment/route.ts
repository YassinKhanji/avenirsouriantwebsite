import { changeAppointment } from '@/lib/appointments';
import { changeGoogleCalendarAppointment } from '@/lib/googleCalendar';
import { getRecipients } from '@/lib/mailer';
import { requireFamily } from '@/server/familyAuth';
import { route } from '@/server/http';
import { date, id, oneOf, time } from '@/server/input';
import { bookMeeting, meetingMail, tellMeetingChanged } from '@/server/meetings';

/** A family books, moves or cancels its own meeting with the centre. Both sides are told by email. */
export const POST = route(async (req, input) => {
  const account = await requireFamily(req);
  const action = oneOf(input, 'action', ['book', 'move', 'cancel']);
  if (action === 'book') return bookMeeting(account, input);
  const change = action === 'cancel' ? 'cancel' : { date: date(input, 'date'), time: time(input, 'time') };
  const was = await changeAppointment(id(input), change, account.id);
  if (was.calendarEventId) await changeGoogleCalendarAppointment(was.calendarEventId, change);
  const { to, cc } = getRecipients();
  await Promise.all([tellMeetingChanged(was, change), meetingMail({
    to, cc, replyTo: was.email, subject: `Meeting ${change === 'cancel' ? 'cancelled' : 'moved'} — ${was.name}`,
    text: `${was.name} (${was.email})\nThe meeting of ${was.oldDate} at ${was.oldTime} was ${change === 'cancel' ? 'cancelled' : `moved to ${change.date} at ${change.time}`} from the family page.`,
  })]);
});
