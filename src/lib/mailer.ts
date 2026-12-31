import nodemailer, { type SendMailOptions } from 'nodemailer';
import { MAIL_HEAD, fromText } from './mailFrame';

/** The site's own mailbox, shared by every form. */
export function getTransporter() {
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS ? process.env.SMTP_PASS.replace(/\s+/g, '') : '';

  if (!user || !pass) {
    throw new Error(
      'SMTP credentials are missing. Please configure SMTP_USER and SMTP_PASS in your environment variables (or Vercel project settings).'
    );
  }

  const host = process.env.SMTP_HOST || 'smtp.gmail.com';
  const port = process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT, 10) : 465;

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
    connectionTimeout: 10000,
  });
}

/** Every email leaves through here, in the centre's look. A text without its own HTML gets one with the same words. */
export async function post(mail: SendMailOptions & { subject: string }) {
  const html = mail.html ?? fromText(mail.subject, String(mail.text ?? ''));
  return getTransporter().sendMail({ ...mail, html, attachments: [MAIL_HEAD, ...(mail.attachments ?? [])] });
}

/** Where form emails go, with a copy to the sending mailbox when it is a different one. */
export function getRecipients() {
  const to = process.env.CONTACT_EMAIL || 'administration@avenirsouriant.com';
  const user = process.env.SMTP_USER;
  return { to, cc: user && user.toLowerCase() !== to.toLowerCase() ? user : undefined };
}
