import {
  generateAdminContactEmail,
  type ContactBody,
} from '@/lib/emailTemplates';
import { getRecipients, post } from '@/lib/mailer';

export async function POST(request: Request) {
  try {
    const body: ContactBody = await request.json();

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

      await post({
        from: `"Avenir Souriant Website" <${process.env.SMTP_USER || 'avenirsouriant313@gmail.com'}>`,
        to: recipient,
        cc: ccRecipient,
        replyTo: body.email,
        subject: `New Contact Message — ${body.name}`,
        html: htmlContent,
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
