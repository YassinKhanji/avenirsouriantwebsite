import path from 'path';
import fs from 'fs';
import {
  generateAdminContactEmail,
  type ContactBody,
} from '@/lib/emailTemplates';
import { getRecipients, getTransporter } from '@/lib/mailer';

function getLogoAttachments() {
  const logoPath = path.join(process.cwd(), 'public', 'images', 'logo.png');
  if (fs.existsSync(logoPath)) {
    return [
      {
        filename: 'logo.png',
        path: logoPath,
        cid: 'as-logo',
      },
    ];
  }
  return [];
}

export async function POST(request: Request) {
  try {
    const transporter = getTransporter();
    const body: ContactBody = await request.json();
    const attachments = getLogoAttachments();

    if (body.type === 'contact') {
      // Validate required fields
      if (!body.name || !body.email || !body.phone) {
        return Response.json(
          { error: 'Please fill in all required fields.' },
          { status: 400 }
        );
      }

      const htmlContent = generateAdminContactEmail(body);
      const { to: recipient, cc: ccRecipient } = getRecipients();

      await transporter.sendMail({
        from: `"Avenir Souriant Website" <${process.env.SMTP_USER || 'avenirsouriant313@gmail.com'}>`,
        to: recipient,
        cc: ccRecipient,
        replyTo: body.email,
        subject: `New Contact Message — ${body.name}`,
        html: htmlContent,
        attachments,
      });

      return Response.json({ success: true, message: 'Message sent successfully!' });

    } else {
      return Response.json(
        { error: 'Invalid request type.' },
        { status: 400 }
      );
    }
  } catch (error: any) {
    console.error('Email send error:', error);
    const message = error?.message || '';
    const isConfigError = message.includes('SMTP credentials');

    return Response.json(
      {
        error: isConfigError
          ? message
          : process.env.NODE_ENV === 'development'
          ? `Failed to send email: ${message}`
          : 'Failed to send email. Please try again later.',
      },
      { status: 500 }
    );
  }
}
