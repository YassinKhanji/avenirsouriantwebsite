import path from 'path';
import fs from 'fs';
import {
  generateConfirmationEmail,
  generateAdminRegistrationEmail,
  generateAdminContactEmail,
  type RegistrationBody,
  type ContactBody,
} from '@/lib/emailTemplates';
import { generateICS } from '@/lib/icsGenerator';
import { getRecipients, getTransporter } from '@/lib/mailer';
import { bookSlot, resolveAppointmentMeetingLink, saveMeetingLink } from '@/lib/appointments';
import { databaseConfigured } from '@/server/db';
import { Refusal, fault } from '@/server/http';
import { saveRegistration } from '@/server/registrations';

const SLOT_ERRORS: Record<string, string> = {
  no_such_slot: 'This time slot does not exist. Please select another slot.',
  slot_passed: 'This time has already passed. Please select another slot.',
  slot_full: 'This time slot is now fully booked (maximum 2 participants). Please choose another time slot.',
};

type RequestBody = RegistrationBody | ContactBody;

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
    const body: RequestBody = await request.json();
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

    } else if (body.type === 'registration') {
      const isAdultSelf = body.registrationPathway === 'adult' || body.relationship === 'Does not apply';

      // Validate required contact fields
      if (typeof body.email !== 'string' || !/^[^\s@<>",;]+@[^\s@<>",;]+\.[^\s@<>",;.]{2,}$/.test(body.email.trim())) {
        return Response.json(
          { error: 'Please provide a valid email address.' },
          { status: 400 }
        );
      }

      if (isAdultSelf) {
        if (!body.phone) {
          return Response.json(
            { error: 'Please provide your phone number.' },
            { status: 400 }
          );
        }
      } else {
        if (!body.guardianName || !body.phone || !body.relationship) {
          return Response.json(
            { error: 'Please fill in all required parent/guardian details.' },
            { status: 400 }
          );
        }
      }

      if (!body.students || body.students.length === 0) {
        return Response.json(
          { error: 'Please add at least one student.' },
          { status: 400 }
        );
      }

      // Check adult self-registration age requirement on server
      if (isAdultSelf && body.students[0]?.dateOfBirth) {
        const parts = body.students[0].dateOfBirth.split('-');
        if (parts.length === 3) {
          const birthDate = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
          const now = new Date();
          let age = now.getFullYear() - birthDate.getFullYear();
          const m = now.getMonth() - birthDate.getMonth();
          if (m < 0 || (m === 0 && now.getDate() < birthDate.getDate())) {
            age--;
          }
          if (age < 18) {
            return Response.json(
              {
                error:
                  'Students under 18 must be registered by a parent or legal guardian. Please select "My child / a student under 18".',
              },
              { status: 400 }
            );
          }
        }
      }

      // Keep the registration first. If the database is down the emails still go, so no family is lost.
      let account: string | undefined;
      if (databaseConfigured()) {
        try {
          account = await saveRegistration(body);
        } catch (e) {
          console.error('Registration not saved:', fault(e));
        }
      }

      const { to: recipient, cc: ccRecipient } = getRecipients();

      const subjectName = isAdultSelf
        ? (body.students[0]?.fullName || 'Adult Student')
        : (body.guardianName || 'Registrant');

      // Generate ICS calendar attachment and native invite if appointment data is present
      const calendarAttachments: { filename: string; content: string; contentType: string }[] = [];
      let icalEvent: { filename: string; method: string; content: string } | undefined = undefined;

      if (body.appointmentDate && body.appointmentTime && body.appointmentType) {
        const studentDetailsStr = body.students
          .map((s) => {
            const [y, m, d] = (s.dateOfBirth || '').split('-');
            const fDob = y && m && d ? `${d}/${m}/${y}` : s.dateOfBirth || '';
            return `${s.fullName}${fDob ? ` (DOB: ${fDob})` : ''}`;
          })
          .join(', ');

        // Hold the slot before the calendar event is made, so a full slot leaves no event behind.
        let booking: { id: string; meetingLink: string | null } | undefined;
        if (account) {
          try {
            booking = await bookSlot({
              account,
              date: body.appointmentDate,
              time: body.appointmentTime,
              kind: body.appointmentType === 'in-person' ? 'in-person' : 'virtual',
              virtualOption: body.virtualOption === 'phone' ? 'phone' : 'meet',
              name: subjectName,
              phone: body.phone ?? '',
              students: body.students.map((s) => s.fullName).join(', '),
            });
          } catch (e) {
            if (e instanceof Refusal) return Response.json({ error: SLOT_ERRORS[e.code] ?? SLOT_ERRORS.slot_full }, { status: 409 });
            console.error('Appointment not saved:', fault(e));
          }
        }

        let meetingLink = booking?.meetingLink ?? undefined;
        if (!meetingLink && body.appointmentType === 'virtual' && body.virtualOption !== 'phone') {
          const resolved = await resolveAppointmentMeetingLink({
            date: body.appointmentDate,
            time: body.appointmentTime,
            registrantName: subjectName,
            registrantEmail: body.email,
            registrantPhone: body.phone,
            studentDetails: studentDetailsStr,
            type: body.appointmentType,
            virtualOption: body.virtualOption,
          });
          meetingLink = resolved.meetingLink;
          if (booking) {
            await saveMeetingLink(booking.id, meetingLink, resolved.calendarEventId).catch((e) => console.error('Meeting link not saved:', fault(e)));
          }
        }
        body.meetingLink = meetingLink;

        const icsContent = generateICS({
          date: body.appointmentDate,
          time: body.appointmentTime,
          type: body.appointmentType,
          virtualOption: body.virtualOption,
          meetingLink,
          registrantName: subjectName,
          registrantEmail: body.email,
          registrantPhone: body.phone,
          studentDetails: studentDetailsStr,
        });
        calendarAttachments.push({
          filename: 'appointment.ics',
          content: icsContent,
          contentType: 'text/calendar; method=REQUEST',
        });
        icalEvent = {
          filename: 'appointment.ics',
          method: 'REQUEST',
          content: icsContent,
        };
      }

      // Format student names and DOBs for prominent admin notification
      const studentsDobSummary = body.students
        .map((s) => {
          const [y, m, d] = (s.dateOfBirth || '').split('-');
          const fDob = y && m && d ? `${d}/${m}/${y}` : s.dateOfBirth || '';
          return `${s.fullName}${fDob ? ` (DOB: ${fDob})` : ''}`;
        })
        .join(', ');

      // 1. Send notification to administration
      const adminHtmlContent = generateAdminRegistrationEmail(body);
      await transporter.sendMail({
        from: `"Avenir Souriant Website" <${process.env.SMTP_USER || 'avenirsouriant313@gmail.com'}>`,
        to: recipient,
        cc: ccRecipient,
        replyTo: body.email,
        subject: `New Registration — ${subjectName} [Student: ${studentsDobSummary}]`,
        html: adminHtmlContent,
        attachments: [...attachments, ...calendarAttachments],
        icalEvent,
      });

      // 2. Generate and send confirmation of receipt to the registrant
      const confirmationHtml = generateConfirmationEmail(body);
      try {
        await transporter.sendMail({
          from: `"Avenir Souriant" <${process.env.SMTP_USER || 'avenirsouriant313@gmail.com'}>`,
          to: body.email,
          replyTo: process.env.CONTACT_EMAIL || 'administration@avenirsouriant.com',
          subject: 'Confirmation of Registration Receipt — Avenir Souriant',
          html: confirmationHtml,
          attachments: [...attachments, ...calendarAttachments],
          icalEvent,
        });
      } catch (confirmError) {
        console.error('Confirmation email send error:', confirmError);
        // Note: logged, admin notification was already sent
      }

      return Response.json({
        success: true,
        message: 'Registration submitted successfully!',
        meetingLink: body.meetingLink,
      });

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
