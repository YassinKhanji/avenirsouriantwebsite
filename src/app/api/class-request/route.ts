import { classRequestEmail, parseClassRequest } from '@/lib/classRequest';
import { getRecipients, getTransporter } from '@/lib/mailer';

/** Registrations already emailed by this server instance, so "Try again" does not send a second copy. */
const sent = new Set<string>();

export async function POST(request: Request) {
  const raw = await request.text();
  if (raw.length > 10_000) return Response.json({ error: 'Too large.' }, { status: 413 });

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return Response.json({ error: 'Invalid request.' }, { status: 400 });
  }
  const registration = parseClassRequest(body);
  if (!registration) return Response.json({ error: 'Some answers are missing or not valid.' }, { status: 400 });
  if (sent.has(registration.submissionId)) return Response.json({ success: true });

  try {
    const { to, cc } = getRecipients();
    await getTransporter().sendMail({
      from: `"Avenir Souriant Website" <${process.env.SMTP_USER}>`,
      to,
      cc,
      replyTo: registration.email,
      messageId: `<class-${registration.submissionId.replace(/[^\w-]/g, '')}@avenirsouriant.com>`,
      ...classRequestEmail(registration),
    });
  } catch (error) {
    console.error('Class request email error:', error);
    return Response.json({ error: 'The email could not be sent. Please try again.' }, { status: 500 });
  }

  if (sent.size > 500) sent.clear();
  sent.add(registration.submissionId);
  return Response.json({ success: true });
}
