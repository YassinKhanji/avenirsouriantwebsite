export interface StudentData {
  fullName: string;
  dateOfBirth: string;
  gender: string;
  currentGrade?: string;
  courses: string[];
  addAnotherStudent?: string;
  courseId?: string;
  courseName?: string;
  assignedSession?: string;
  educationType?: 'grade' | 'level';
  educationValue?: string;
  educationOther?: string;
}

export interface RegistrationBody {
  type: 'registration';
  registrationPathway?: 'parent' | 'adult';
  guardianName?: string;
  email: string;
  phone?: string;
  relationship: string;
  relationshipOther?: string;
  preferredLanguage?: 'English' | 'French' | 'Arabic' | string;
  paymentMethod?: string;
  paymentMethodOther?: string;
  confirmationAgreed?: boolean;
  students: StudentData[];
  appointmentDate?: string;
  appointmentTime?: string;
  appointmentType?: 'virtual' | 'in-person';
  virtualOption?: 'meet' | 'phone';
  meetingLink?: string;
}

export interface ContactBody {
  type: 'contact';
  name: string;
  email: string;
  phone: string;
  comment: string;
}

/** Typed text goes into an email as text: a name such as "<a href=...>" must not become a link in the centre's mailbox. */
function safe<T>(value: T): T {
  if (typeof value === 'string') {
    return value.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!) as T;
  }
  if (Array.isArray(value)) return value.map(safe) as T;
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, safe(v)])) as T;
  return value;
}

/**
 * 1. Confirmation Email sent to the Registrant
 * Designed strictly following free-html-email-template
 */
export function generateConfirmationEmail(body: RegistrationBody): string {
  body = safe(body);
  const isAdultSelf = body.registrationPathway === 'adult' || body.relationship === 'Does not apply';
  const recipientGreetingName = isAdultSelf
    ? (body.students[0]?.fullName || 'Student')
    : (body.guardianName || 'Parent / Guardian');

  const relationshipDisplay = isAdultSelf
    ? 'Self (Adult Student 18+)'
    : body.relationship === 'Other' && body.relationshipOther
    ? body.relationshipOther
    : body.relationship;

  const pathwayLabel = isAdultSelf
    ? 'Adult Self-Registration (Path B)'
    : 'Parent / Guardian Registration (Path A)';

  const studentsHtml = body.students.map((student, index) => {
    const [y, m, d] = (student.dateOfBirth || '').split('-');
    const formattedDob = y && m && d ? `${d}/${m}/${y}` : student.dateOfBirth || '';
    const coursesDisplay = student.courseName || (
      Array.isArray(student.courses) && student.courses.length > 0
        ? student.courses.join(', ')
        : (student as unknown as { course?: string }).course || 'None selected'
    );
    const educationLabel = student.educationType === 'level' ? 'Level of Education' : 'Current Grade';
    const educationDisplay = student.educationValue
      ? `${student.educationValue}${student.educationOther ? ` (${student.educationOther})` : ''}`
      : student.currentGrade || '';

    return `
    <table align="center" style="width: 100%; border-collapse: collapse; text-align: left; font-family: 'Helvetica', Arial, sans-serif; font-size: 14px; margin-bottom: 16px; border: 1px solid #e5e5e5; background-color: #ffffff;">
      <tbody>
        <tr style="background-color: #f8f9fa;">
          <td colspan="2" style="padding: 10px 14px; font-weight: 600; color: #000000; border-bottom: 1px solid #e5e5e5; font-size: 15px;">
            Student ${index + 1}: ${student.fullName}
          </td>
        </tr>
        <tr>
          <td style="padding: 10px 14px; font-weight: 600; color: #495057; width: 140px; border-bottom: 1px solid #eeeeee;">Full Name</td>
          <td style="padding: 10px 14px; font-weight: 700; color: #000000; border-bottom: 1px solid #eeeeee;">${student.fullName}</td>
        </tr>
        <tr>
          <td style="padding: 10px 14px; font-weight: 600; color: #495057; width: 140px; border-bottom: 1px solid #eeeeee;">Selected Course</td>
          <td style="padding: 10px 14px; font-weight: 600; color: #000000; border-bottom: 1px solid #eeeeee;">${coursesDisplay}</td>
        </tr>
        ${student.assignedSession ? `
        <tr>
          <td style="padding: 10px 14px; font-weight: 600; color: #495057; width: 140px; border-bottom: 1px solid #eeeeee;">Assigned Session</td>
          <td style="padding: 10px 14px; color: #1e40af; font-weight: 700; border-bottom: 1px solid #eeeeee;">${student.assignedSession}</td>
        </tr>
        ` : ''}
        <tr>
          <td style="padding: 10px 14px; font-weight: 600; color: #495057; width: 140px; border-bottom: 1px solid #eeeeee;">Date of Birth</td>
          <td style="padding: 10px 14px; color: #000000; border-bottom: 1px solid #eeeeee;">${formattedDob}</td>
        </tr>
        <tr>
          <td style="padding: 10px 14px; font-weight: 600; color: #495057; width: 140px; border-bottom: 1px solid #eeeeee;">Gender</td>
          <td style="padding: 10px 14px; color: #000000; border-bottom: 1px solid #eeeeee;">${student.gender}</td>
        </tr>
        ${educationDisplay ? `
        <tr>
          <td style="padding: 10px 14px; font-weight: 600; color: #495057; width: 140px;">${educationLabel}</td>
          <td style="padding: 10px 14px; color: #000000;">${educationDisplay}</td>
        </tr>
        ` : ''}
      </tbody>
    </table>
  `;
  }).join('');

  return `<!-- Free to use, HTML email template designed & built by FullSphere. Learn more about us at www.fullsphere.co.uk -->

<!DOCTYPE HTML PUBLIC "-//W3C//DTD XHTML 1.0 Transitional //EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">

<head>

  <!--[if gte mso 9]>
  <xml>
    <o:OfficeDocumentSettings>
      <o:AllowPNG/>
      <o:PixelsPerInch>96</o:PixelsPerInch>
    </o:OfficeDocumentSettings>
  </xml>
  <![endif]-->

  <meta http-equiv="Content-Type" content="text/html; charset=UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="x-apple-disable-message-reformatting">
  <!--[if !mso]><!--><meta http-equiv="X-UA-Compatible" content="IE=edge"><!--<![endif]-->

  <title>Course Registration Confirmation — Avenir Souriant</title>

  <!-- Start stylesheet -->
  <style type="text/css">
    a,a[href],a:hover, a:link, a:visited {
      text-decoration: none!important;
      color: #0000EE;
    }
    .link {
      text-decoration: underline!important;
    }
    p, p:visited {
      font-size:15px;
      line-height:24px;
      font-family:'Helvetica', Arial, sans-serif;
      font-weight:300;
      text-decoration:none;
      color: #000000;
    }
    h1 {
      font-size:22px;
      line-height:28px;
      font-family:'Helvetica', Arial, sans-serif;
      font-weight:normal;
      text-decoration:none;
      color: #000000;
    }
    .ExternalClass p, .ExternalClass span, .ExternalClass font, .ExternalClass td {line-height: 100%;}
    .ExternalClass {width: 100%;}
  </style>
  <!-- End stylesheet -->

</head>

  <body style="text-align: center; margin: 0; padding-top: 10px; padding-bottom: 10px; padding-left: 0; padding-right: 0; -webkit-text-size-adjust: 100%;background-color: #f2f4f6; color: #000000" align="center">
  
  <div style="text-align: center;">

    <!-- Start container for logo -->
    <table align="center" style="text-align: center; vertical-align: top; width: 600px; max-width: 600px; background-color: #ffffff;" width="600">
      <tbody>
        <tr>
          <td style="width: 596px; vertical-align: top; padding-left: 0; padding-right: 0; padding-top: 25px; padding-bottom: 20px;" width="596">
            <a href="https://avenirsouriant.com" target="_blank" style="text-decoration: none;">
              <img style="width: 180px; max-width: 180px; height: auto; text-align: center;" alt="Avenir Souriant" src="cid:as-logo" align="center" width="180">
            </a>
          </td>
        </tr>
      </tbody>
    </table>
    <!-- End container for logo -->

    <!-- Start single column section -->
    <table align="center" style="text-align: center; vertical-align: top; width: 600px; max-width: 600px; background-color: #ffffff;" width="600">
      <tbody>
        <tr>
          <td style="width: 596px; vertical-align: top; padding-left: 30px; padding-right: 30px; padding-top: 10px; padding-bottom: 40px;" width="596">

            <h1 style="font-size: 22px; line-height: 28px; font-family: 'Helvetica', Arial, sans-serif; font-weight: 600; text-decoration: none; color: #000000; margin: 0 0 16px; text-align: left;">
              Registration Confirmation
            </h1>

            <p style="font-size: 15px; line-height: 24px; font-family: 'Helvetica', Arial, sans-serif; font-weight: 400; text-decoration: none; color: #000000; text-align: left; margin: 0 0 12px;">
              Dear ${recipientGreetingName},
            </p>

            <p style="font-size: 15px; line-height: 24px; font-family: 'Helvetica', Arial, sans-serif; font-weight: 400; text-decoration: none; color: #555555; text-align: left; margin: 0 0 16px;">
              Thank you for registering with <strong>Avenir Souriant</strong>. We have received your registration information. Our team will contact you with confirmation and payment details.
            </p>

            <table align="center" style="width: 100%; border-collapse: collapse; text-align: left; margin: 0 0 20px; background-color: #eff6ff; border-left: 4px solid #3b82f6;">
              <tbody>
                <tr>
                  <td style="padding: 12px 16px;">
                    <p style="font-size: 13px; line-height: 20px; font-family: 'Helvetica', Arial, sans-serif; font-weight: 500; color: #1e40af; margin: 0;">
                      ℹ️ <strong>Please note:</strong> Submitting this form does not guarantee a place in the selected course. Registration is confirmed once you receive confirmation from Avenir Souriant.
                    </p>
                  </td>
                </tr>
              </tbody>
            </table>

            ${body.appointmentDate && body.appointmentTime ? (() => {
              const [ay, am, ad] = body.appointmentDate!.split('-');
              const appointmentDateObj = new Date(Number(ay), Number(am) - 1, Number(ad));
              const dayName = appointmentDateObj.toLocaleDateString('en-US', { weekday: 'long' });
              const monthName = appointmentDateObj.toLocaleDateString('en-US', { month: 'long' });
              const [aHour, aMin] = body.appointmentTime!.split(':').map(Number);
              const ampm = aHour >= 12 ? 'PM' : 'AM';
              const displayHour = aHour > 12 ? aHour - 12 : aHour === 0 ? 12 : aHour;
              const displayTime = `${displayHour}:${aMin.toString().padStart(2, '0')} ${ampm}`;
              
              let endM = aMin + 15;
              let endH = aHour;
              if (endM >= 60) {
                endM = 0;
                endH += 1;
              }
              const endAmpm = endH >= 12 ? 'PM' : 'AM';
              const endDisplayH = endH > 12 ? endH - 12 : endH === 0 ? 12 : endH;
              const displayEndTime = `${endDisplayH}:${endM.toString().padStart(2, '0')} ${endAmpm}`;

              const isVirtual = body.appointmentType === 'virtual';
              const isPhone = isVirtual && body.virtualOption === 'phone';
              const meetLink = body.meetingLink;

              const studentNamesAndDobs = body.students.map((s) => {
                const [y, m, d] = (s.dateOfBirth || '').split('-');
                const fDob = y && m && d ? `${d}/${m}/${y}` : s.dateOfBirth || 'N/A';
                return `<strong>${s.fullName}</strong> (Birth Date: ${fDob})`;
              }).join(', ');

              return `
            <!-- APPOINTMENT BOX -->
            <table align="center" style="width: 100%; border-collapse: collapse; text-align: left; margin: 0 0 24px;">
              <tbody>
                <tr>
                  <td style="background-color: #fff5eb; border-left: 4px solid #ff9f43; padding: 18px 20px;">
                    <p style="font-size: 16px; line-height: 24px; font-family: 'Helvetica', Arial, sans-serif; font-weight: 700; color: #000000; margin: 0 0 10px;">
                      📅 Your Fit Assessment Appointment
                    </p>
                    <p style="font-size: 14px; line-height: 22px; font-family: 'Helvetica', Arial, sans-serif; font-weight: 400; color: #000000; margin: 0 0 10px;">
                      <strong>Date:</strong> ${dayName}, ${monthName} ${ad}, ${ay}<br />
                      <strong>Time:</strong> ${displayTime} — ${displayEndTime} (15 minutes — Eastern Time)<br />
                      <strong>Booked For:</strong> ${recipientGreetingName}<br />
                      <strong>Student(s):</strong> ${studentNamesAndDobs}<br />
                      <strong>Meeting Format:</strong> ${
                        !isVirtual
                          ? '🏫 In-Person (8990 Boul. Michel-Chartrand, Anjou, QC)'
                          : isPhone
                          ? `📞 Phone Call (We will call ${body.phone || 'your phone number'})`
                          : `💻 Google Meet Video Call`
                      }
                    </p>
                    ${isVirtual && !isPhone ? (
                      meetLink ? `
                    <div style="margin: 12px 0 8px;">
                      <a href="${meetLink}" target="_blank" style="background-color: #ff9f43; color: #ffffff; padding: 10px 18px; border-radius: 6px; font-size: 14px; font-weight: 600; text-decoration: none; display: inline-block;">
                        📹 Join Google Meet Call
                      </a>
                      <p style="font-size: 12px; color: #666666; margin: 6px 0 0;">
                        Meeting link: <a href="${meetLink}" style="color: #ff9f43; text-decoration: underline;">${meetLink}</a>
                      </p>
                    </div>
                    ` : `
                    <div style="margin: 12px 0 8px; background-color: #f8f9fa; border-left: 3px solid #ff9f43; padding: 10px 14px; border-radius: 4px;">
                      <p style="font-size: 13px; line-height: 20px; color: #555555; margin: 0;">
                        📹 <strong>Google Meet Call:</strong> A video call link will be provided in your calendar invite and emailed prior to your scheduled session.
                      </p>
                    </div>
                    `
                    ) : ''}
                    <p style="font-size: 13px; line-height: 20px; font-family: 'Helvetica', Arial, sans-serif; font-weight: 400; color: #666666; margin: 8px 0 0;">
                      A calendar invite (.ics) is attached to this email. You can add it directly to Google Calendar, Apple Calendar, or Outlook.
                    </p>
                  </td>
                </tr>
              </tbody>
            </table>`;
            })() : `
            <!-- 24-HOUR NOTICE BOX -->
            <table align="center" style="width: 100%; border-collapse: collapse; text-align: left; margin: 0 0 24px;">
              <tbody>
                <tr>
                  <td style="background-color: #f8f9fa; border-left: 4px solid #000000; padding: 16px 20px;">
                    <p style="font-size: 15px; line-height: 24px; font-family: 'Helvetica', Arial, sans-serif; font-weight: 400; color: #000000; margin: 0;">
                      Our administrative team is currently reviewing your registration details. <strong>You should hear from us within the next 24 hours</strong> to finalize your schedule, confirm class placement, and complete enrollment.
                    </p>
                  </td>
                </tr>
              </tbody>
            </table>`}

            <!-- Student(s) Heading -->
            <h2 style="font-size: 17px; line-height: 24px; font-family: 'Helvetica', Arial, sans-serif; font-weight: 600; text-decoration: none; color: #000000; text-align: left; margin: 24px 0 12px; border-bottom: 1px solid #e5e5e5; padding-bottom: 8px;">
              Student Information (${body.students.length})
            </h2>

            ${studentsHtml}

            <!-- Guardian / Registrant Details Heading -->
            <h2 style="font-size: 17px; line-height: 24px; font-family: 'Helvetica', Arial, sans-serif; font-weight: 600; text-decoration: none; color: #000000; text-align: left; margin: 28px 0 12px; border-bottom: 1px solid #e5e5e5; padding-bottom: 8px;">
              ${isAdultSelf ? 'Registrant Information' : 'Guardian Information'}
            </h2>

            <table align="center" style="width: 100%; border-collapse: collapse; text-align: left; font-family: 'Helvetica', Arial, sans-serif; font-size: 14px; margin-bottom: 24px; border: 1px solid #e5e5e5; background-color: #ffffff;">
              <tbody>
                <tr>
                  <td style="padding: 10px 14px; font-weight: 600; color: #495057; width: 150px; border-bottom: 1px solid #eeeeee;">Registration Type</td>
                  <td style="padding: 10px 14px; color: #000000; font-weight: 700; border-bottom: 1px solid #eeeeee;">${pathwayLabel}</td>
                </tr>
                ${!isAdultSelf ? `
                <tr>
                  <td style="padding: 10px 14px; font-weight: 600; color: #495057; width: 150px; border-bottom: 1px solid #eeeeee;">Full Name</td>
                  <td style="padding: 10px 14px; color: #000000; border-bottom: 1px solid #eeeeee;">${body.guardianName || ''}</td>
                </tr>
                ` : ''}
                <tr>
                  <td style="padding: 10px 14px; font-weight: 600; color: #495057; width: 150px; border-bottom: 1px solid #eeeeee;">Email</td>
                  <td style="padding: 10px 14px; color: #000000; border-bottom: 1px solid #eeeeee;">
                    <a href="mailto:${body.email}" style="color: #0000EE; text-decoration: underline;">${body.email}</a>
                  </td>
                </tr>
                ${body.phone ? `
                <tr>
                  <td style="padding: 10px 14px; font-weight: 600; color: #495057; width: 150px; border-bottom: 1px solid #eeeeee;">Phone</td>
                  <td style="padding: 10px 14px; color: #000000; border-bottom: 1px solid #eeeeee;">${body.phone}</td>
                </tr>
                ` : ''}
                <tr>
                  <td style="padding: 10px 14px; font-weight: 600; color: #495057; width: 150px; border-bottom: 1px solid #eeeeee;">Relationship</td>
                  <td style="padding: 10px 14px; color: #000000; border-bottom: 1px solid #eeeeee;">${relationshipDisplay}</td>
                </tr>
                ${body.preferredLanguage ? `
                <tr>
                  <td style="padding: 10px 14px; font-weight: 600; color: #495057; width: 150px; border-bottom: 1px solid #eeeeee;">Preferred Language</td>
                  <td style="padding: 10px 14px; color: #000000; border-bottom: 1px solid #eeeeee;">${body.preferredLanguage}</td>
                </tr>
                ` : ''}
                ${body.paymentMethod ? `
                <tr>
                  <td style="padding: 10px 14px; font-weight: 600; color: #495057; width: 150px;">Payment Method</td>
                  <td style="padding: 10px 14px; color: #000000;">${body.paymentMethod}${body.paymentMethodOther ? ` (${body.paymentMethodOther})` : ''}</td>
                </tr>
                ` : ''}
              </tbody>
            </table>

            <!-- Button -->
            <table align="center" style="width: 100%; border-collapse: collapse; text-align: center; margin: 30px 0 10px;">
              <tbody>
                <tr>
                  <td align="center">
                    <a href="https://avenirsouriant.com" target="_blank" style="background-color: #000000; font-size: 15px; line-height: 22px; font-family: 'Helvetica', Arial, sans-serif; font-weight: normal; text-decoration: none; padding: 12px 25px; color: #ffffff; border-radius: 4px; display: inline-block; mso-padding-alt: 0;">
                      <!--[if mso]>
                      <i style="letter-spacing: 25px; mso-font-width: -100%; mso-text-raise: 30pt;">&nbsp;</i>
                      <![endif]-->
                      <span style="mso-text-raise: 15pt; color: #ffffff;">Visit Website</span>
                      <!--[if mso]>
                      <i style="letter-spacing: 25px; mso-font-width: -100%;">&nbsp;</i>
                      <![endif]-->
                    </a>
                  </td>
                </tr>
              </tbody>
            </table>

          </td>
        </tr>
      </tbody>
    </table>
    <!-- End single column section -->

    <!-- Start footer -->
    <table align="center" style="text-align: center; vertical-align: top; width: 600px; max-width: 600px; background-color: #000000;" width="600">
      <tbody>
        <tr>
          <td style="width: 596px; vertical-align: top; padding-left: 30px; padding-right: 30px; padding-top: 30px; padding-bottom: 30px;" width="596">

            <p style="font-size: 15px; line-height: 24px; font-family: 'Helvetica', Arial, sans-serif; font-weight: 600; text-decoration: none; color: #ffffff; margin: 0 0 6px;">
              Avenir Souriant
            </p>

            <p style="font-size: 13px; line-height: 24px; font-family: 'Helvetica', Arial, sans-serif; font-weight: 400; text-decoration: none; color: #cccccc; margin: 0 0 6px;">
              Empowering Youth & Building Futures
            </p>

            <p style="margin-bottom: 0; font-size: 13px; line-height: 24px; font-family: 'Helvetica', Arial, sans-serif; font-weight: 400; text-decoration: none; color: #ffffff;">
              <a target="_blank" style="text-decoration: underline; color: #ffffff;" href="https://avenirsouriant.com">
                www.avenirsouriant.com
              </a>
            </p>

          </td>
        </tr>
      </tbody>
    </table>
    <!-- End footer -->

    <!-- Start sub-footer section -->
    <table align="center" style="text-align: center; vertical-align: top; width: 600px; max-width: 600px;" width="600">
      <tbody>
        <tr>
          <td style="width: 596px; vertical-align: top; padding-left: 30px; padding-right: 30px; padding-top: 20px; padding-bottom: 30px;" width="596">
            <p style="font-size: 12px; line-height: 18px; font-family: 'Helvetica', Arial, sans-serif; font-weight: normal; text-decoration: none; color: #919293; margin: 0;">
              This is an automated confirmation of your course registration sent to ${body.email}.<br />
              Have questions? Contact us at <a style="text-decoration: underline; color: #000000;" href="mailto:administration@avenirsouriant.com"><u>administration@avenirsouriant.com</u></a>
            </p>
          </td>
        </tr>
      </tbody>
    </table>
    <!-- End sub-footer section -->

  </div>

  </body>
</html>
  `;
}

/**
 * 2. Notification Email sent to Administration
 * Designed strictly following free-html-email-template
 */
export function generateAdminRegistrationEmail(body: RegistrationBody): string {
  body = safe(body);
  const isAdultSelf = body.registrationPathway === 'adult' || body.relationship === 'Does not apply';
  const subjectName = isAdultSelf
    ? (body.students[0]?.fullName || 'Adult Student')
    : (body.guardianName || 'Registrant');

  const relationshipDisplay = isAdultSelf
    ? 'Self (Adult Student 18+)'
    : body.relationship === 'Other' && body.relationshipOther
    ? body.relationshipOther
    : body.relationship;

  const pathwayLabel = isAdultSelf
    ? 'Adult Self-Registration (Path B)'
    : 'Parent / Guardian Registration (Path A)';

  const studentsHtml = body.students.map((student, index) => {
    const [y, m, d] = (student.dateOfBirth || '').split('-');
    const formattedDob = y && m && d ? `${d}/${m}/${y}` : student.dateOfBirth || '';
    const coursesDisplay = student.courseName || (
      Array.isArray(student.courses) && student.courses.length > 0
        ? student.courses.join(', ')
        : (student as unknown as { course?: string }).course || 'None selected'
    );
    const educationLabel = student.educationType === 'level' ? 'Level of Education' : 'Current Grade';
    const educationDisplay = student.educationValue
      ? `${student.educationValue}${student.educationOther ? ` (${student.educationOther})` : ''}`
      : student.currentGrade || '';

    return `
    <table align="center" style="width: 100%; border-collapse: collapse; text-align: left; font-family: 'Helvetica', Arial, sans-serif; font-size: 14px; margin-bottom: 16px; border: 1px solid #e5e5e5; background-color: #ffffff;">
      <tbody>
        <tr style="background-color: #f8f9fa;">
          <td colspan="2" style="padding: 10px 14px; font-weight: 600; color: #000000; border-bottom: 1px solid #e5e5e5; font-size: 15px;">
            Student ${index + 1}: ${student.fullName}
          </td>
        </tr>
        <tr>
          <td style="padding: 10px 14px; font-weight: 600; color: #495057; width: 140px; border-bottom: 1px solid #eeeeee;">Full Name</td>
          <td style="padding: 10px 14px; font-weight: 700; color: #000000; border-bottom: 1px solid #eeeeee;">${student.fullName}</td>
        </tr>
        <tr>
          <td style="padding: 10px 14px; font-weight: 600; color: #495057; width: 140px; border-bottom: 1px solid #eeeeee;">Course</td>
          <td style="padding: 10px 14px; font-weight: 600; color: #000000; border-bottom: 1px solid #eeeeee;">${coursesDisplay}</td>
        </tr>
        ${student.assignedSession ? `
        <tr>
          <td style="padding: 10px 14px; font-weight: 600; color: #495057; width: 140px; border-bottom: 1px solid #eeeeee;">Assigned Session</td>
          <td style="padding: 10px 14px; color: #1e40af; font-weight: 700; border-bottom: 1px solid #eeeeee;">${student.assignedSession}</td>
        </tr>
        ` : ''}
        <tr>
          <td style="padding: 10px 14px; font-weight: 600; color: #495057; width: 140px; border-bottom: 1px solid #eeeeee;">Date of Birth</td>
          <td style="padding: 10px 14px; color: #000000; border-bottom: 1px solid #eeeeee;">${formattedDob}</td>
        </tr>
        <tr>
          <td style="padding: 10px 14px; font-weight: 600; color: #495057; width: 140px; border-bottom: 1px solid #eeeeee;">Gender</td>
          <td style="padding: 10px 14px; color: #000000; border-bottom: 1px solid #eeeeee;">${student.gender}</td>
        </tr>
        ${educationDisplay ? `
        <tr>
          <td style="padding: 10px 14px; font-weight: 600; color: #495057; width: 140px;">${educationLabel}</td>
          <td style="padding: 10px 14px; color: #000000;">${educationDisplay}</td>
        </tr>
        ` : ''}
      </tbody>
    </table>
  `;
  }).join('');

  return `<!-- Free to use, HTML email template designed & built by FullSphere. Learn more about us at www.fullsphere.co.uk -->

<!DOCTYPE HTML PUBLIC "-//W3C//DTD XHTML 1.0 Transitional //EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">

<head>

  <!--[if gte mso 9]>
  <xml>
    <o:OfficeDocumentSettings>
      <o:AllowPNG/>
      <o:PixelsPerInch>96</o:PixelsPerInch>
    </o:OfficeDocumentSettings>
  </xml>
  <![endif]-->

  <meta http-equiv="Content-Type" content="text/html; charset=UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="x-apple-disable-message-reformatting">
  <!--[if !mso]><!--><meta http-equiv="X-UA-Compatible" content="IE=edge"><!--<![endif]-->

  <title>New Course Registration — ${subjectName}</title>

  <!-- Start stylesheet -->
  <style type="text/css">
    a,a[href],a:hover, a:link, a:visited {
      text-decoration: none!important;
      color: #0000EE;
    }
    .link {
      text-decoration: underline!important;
    }
    p, p:visited {
      font-size:15px;
      line-height:24px;
      font-family:'Helvetica', Arial, sans-serif;
      font-weight:300;
      text-decoration:none;
      color: #000000;
    }
    h1 {
      font-size:22px;
      line-height:28px;
      font-family:'Helvetica', Arial, sans-serif;
      font-weight:normal;
      text-decoration:none;
      color: #000000;
    }
    .ExternalClass p, .ExternalClass span, .ExternalClass font, .ExternalClass td {line-height: 100%;}
    .ExternalClass {width: 100%;}
  </style>
  <!-- End stylesheet -->

</head>

  <body style="text-align: center; margin: 0; padding-top: 10px; padding-bottom: 10px; padding-left: 0; padding-right: 0; -webkit-text-size-adjust: 100%;background-color: #f2f4f6; color: #000000" align="center">
  
  <div style="text-align: center;">

    <!-- Start container for logo -->
    <table align="center" style="text-align: center; vertical-align: top; width: 600px; max-width: 600px; background-color: #ffffff;" width="600">
      <tbody>
        <tr>
          <td style="width: 596px; vertical-align: top; padding-left: 0; padding-right: 0; padding-top: 25px; padding-bottom: 20px;" width="596">
            <a href="https://avenirsouriant.com" target="_blank" style="text-decoration: none;">
              <img style="width: 180px; max-width: 180px; height: auto; text-align: center;" alt="Avenir Souriant" src="cid:as-logo" align="center" width="180">
            </a>
          </td>
        </tr>
      </tbody>
    </table>
    <!-- End container for logo -->

    <!-- Start single column section -->
    <table align="center" style="text-align: center; vertical-align: top; width: 600px; max-width: 600px; background-color: #ffffff;" width="600">
      <tbody>
        <tr>
          <td style="width: 596px; vertical-align: top; padding-left: 30px; padding-right: 30px; padding-top: 10px; padding-bottom: 40px;" width="596">

            <h1 style="font-size: 22px; line-height: 28px; font-family: 'Helvetica', Arial, sans-serif; font-weight: 600; text-decoration: none; color: #000000; margin: 0 0 16px; text-align: left;">
              New Course Registration
            </h1>

            <!-- PROMINENT AT-A-GLANCE SUMMARY -->
            <table align="center" style="width: 100%; border-collapse: collapse; text-align: left; margin: 0 0 20px; background-color: #f8f9fa; border: 1px solid #e2e8f0; border-radius: 6px;">
              <tbody>
                <tr>
                  <td style="padding: 14px 16px;">
                    <p style="font-size: 15px; line-height: 22px; font-family: 'Helvetica', Arial, sans-serif; font-weight: 700; color: #1e293b; margin: 0 0 8px;">
                      📋 Registration Overview
                    </p>
                    <p style="font-size: 14px; line-height: 20px; font-family: 'Helvetica', Arial, sans-serif; color: #334155; margin: 0 0 6px;">
                      <strong>Pathway:</strong> <span style="background-color: #e0f2fe; color: #0369a1; padding: 2px 8px; border-radius: 4px; font-weight: 700;">${pathwayLabel}</span>
                    </p>
                    <p style="font-size: 14px; line-height: 20px; font-family: 'Helvetica', Arial, sans-serif; color: #334155; margin: 0 0 6px;">
                      <strong>Registrant / Contact:</strong> ${subjectName} (${body.email}${body.phone ? ` • ${body.phone}` : ''})
                    </p>
                    ${body.preferredLanguage ? `
                    <p style="font-size: 14px; line-height: 20px; font-family: 'Helvetica', Arial, sans-serif; color: #334155; margin: 0 0 6px;">
                      <strong>Preferred Language:</strong> ${body.preferredLanguage}
                    </p>
                    ` : ''}
                    ${body.paymentMethod ? `
                    <p style="font-size: 14px; line-height: 20px; font-family: 'Helvetica', Arial, sans-serif; color: #334155; margin: 0 0 6px;">
                      <strong>Payment Method:</strong> ${body.paymentMethod}${body.paymentMethodOther ? ` (${body.paymentMethodOther})` : ''}
                    </p>
                    ` : ''}
                    <p style="font-size: 14px; line-height: 20px; font-family: 'Helvetica', Arial, sans-serif; color: #334155; margin: 0;">
                      <strong>Student(s) Registered (${body.students.length}):</strong><br />
                      ${body.students.map((s) => {
                        const [y, m, d] = (s.dateOfBirth || '').split('-');
                        const fDob = y && m && d ? `${d}/${m}/${y}` : s.dateOfBirth || 'Not specified';
                        const cName = s.courseName || (Array.isArray(s.courses) ? s.courses.join(', ') : 'No course');
                        return `• <strong>${s.fullName}</strong> — DOB: <span style="background-color: #fef3c7; color: #92400e; padding: 2px 6px; border-radius: 4px; font-weight: 600;">${fDob}</span> — Course: <strong>${cName}</strong>${s.assignedSession ? ` (${s.assignedSession})` : ''}`;
                      }).join('<br />')}
                    </p>
                  </td>
                </tr>
              </tbody>
            </table>

            ${body.appointmentDate && body.appointmentTime ? (() => {
              const [ay, am, ad] = body.appointmentDate!.split('-');
              const appointmentDateObj = new Date(Number(ay), Number(am) - 1, Number(ad));
              const dayName = appointmentDateObj.toLocaleDateString('en-US', { weekday: 'long' });
              const monthName = appointmentDateObj.toLocaleDateString('en-US', { month: 'long' });
              const [aHour, aMin] = body.appointmentTime!.split(':').map(Number);
              const ampm = aHour >= 12 ? 'PM' : 'AM';
              const displayHour = aHour > 12 ? aHour - 12 : aHour === 0 ? 12 : aHour;
              const displayTime = `${displayHour}:${aMin.toString().padStart(2, '0')} ${ampm}`;

              let endM = aMin + 15;
              let endH = aHour;
              if (endM >= 60) {
                endM = 0;
                endH += 1;
              }
              const endAmpm = endH >= 12 ? 'PM' : 'AM';
              const endDisplayH = endH > 12 ? endH - 12 : endH === 0 ? 12 : endH;
              const displayEndTime = `${endDisplayH}:${endM.toString().padStart(2, '0')} ${endAmpm}`;

              const isVirtual = body.appointmentType === 'virtual';
              const isPhone = isVirtual && body.virtualOption === 'phone';
              const meetLink = body.meetingLink;

              const studentNamesAndDobs = body.students.map((s) => {
                const [y, m, d] = (s.dateOfBirth || '').split('-');
                const fDob = y && m && d ? `${d}/${m}/${y}` : s.dateOfBirth || 'N/A';
                return `<strong>${s.fullName}</strong> (Birth Date: ${fDob})`;
              }).join(', ');

              return `
            <!-- APPOINTMENT SECTION -->
            <table align="center" style="width: 100%; border-collapse: collapse; text-align: left; margin: 0 0 24px;">
              <tbody>
                <tr>
                  <td style="background-color: #fff5eb; border-left: 4px solid #ff9f43; padding: 18px 20px;">
                    <p style="font-size: 16px; line-height: 24px; font-family: 'Helvetica', Arial, sans-serif; font-weight: 700; color: #000000; margin: 0 0 8px;">
                      📅 Fit Assessment Appointment Booked
                    </p>
                    <p style="font-size: 14px; line-height: 22px; font-family: 'Helvetica', Arial, sans-serif; font-weight: 400; color: #000000; margin: 0 0 6px;">
                      <strong>Date:</strong> ${dayName}, ${monthName} ${ad}, ${ay}<br />
                      <strong>Time:</strong> ${displayTime} — ${displayEndTime} (15 minutes — Eastern Time)<br />
                      <strong>Contact Person:</strong> ${subjectName}<br />
                      <strong>Student(s):</strong> ${studentNamesAndDobs}<br />
                      <strong>Format:</strong> ${
                        !isVirtual
                          ? '🏫 In-Person (8990 Boul. Michel-Chartrand, Anjou, QC)'
                          : isPhone
                          ? `📞 Phone Call to ${body.phone || 'client number'}`
                          : `💻 Google Meet Video Call`
                      }
                    </p>
                    ${isVirtual && !isPhone ? `
                    <p style="font-size: 13px; line-height: 20px; font-family: 'Helvetica', Arial, sans-serif; margin: 8px 0 0;">
                      <strong>Google Meet Link:</strong> ${
                        meetLink
                          ? `<a href="${meetLink}" style="color: #ff9f43; text-decoration: underline;">${meetLink}</a>`
                          : `<span style="color: #888888;">Pending configuration (will be generated or provided manually)</span>`
                      }
                    </p>
                    ` : ''}
                    <p style="font-size: 13px; line-height: 20px; font-family: 'Helvetica', Arial, sans-serif; font-weight: 400; color: #666666; margin: 8px 0 0;">
                      A calendar invite (.ics) is attached to this email.
                    </p>
                  </td>
                </tr>
              </tbody>
            </table>`;
            })() : ''}

            <!-- Registrant Details Heading -->
            <h2 style="font-size: 17px; line-height: 24px; font-family: 'Helvetica', Arial, sans-serif; font-weight: 600; text-decoration: none; color: #000000; text-align: left; margin: 0 0 12px; border-bottom: 1px solid #e5e5e5; padding-bottom: 8px;">
              ${isAdultSelf ? 'Registrant Details' : 'Guardian Details'}
            </h2>

            <table align="center" style="width: 100%; border-collapse: collapse; text-align: left; font-family: 'Helvetica', Arial, sans-serif; font-size: 14px; margin-bottom: 24px; border: 1px solid #e5e5e5; background-color: #ffffff;">
              <tbody>
                <tr>
                  <td style="padding: 10px 14px; font-weight: 600; color: #495057; width: 150px; border-bottom: 1px solid #eeeeee;">Registration Type</td>
                  <td style="padding: 10px 14px; color: #000000; font-weight: 700; border-bottom: 1px solid #eeeeee;">${pathwayLabel}</td>
                </tr>
                <tr>
                  <td style="padding: 10px 14px; font-weight: 600; color: #495057; width: 150px; border-bottom: 1px solid #eeeeee;">Full Name</td>
                  <td style="padding: 10px 14px; color: #000000; border-bottom: 1px solid #eeeeee;">${subjectName}</td>
                </tr>
                <tr>
                  <td style="padding: 10px 14px; font-weight: 600; color: #495057; width: 150px; border-bottom: 1px solid #eeeeee;">Email</td>
                  <td style="padding: 10px 14px; color: #000000; border-bottom: 1px solid #eeeeee;">
                    <a href="mailto:${body.email}" style="color: #0000EE; text-decoration: underline;">${body.email}</a>
                  </td>
                </tr>
                ${body.phone ? `
                <tr>
                  <td style="padding: 10px 14px; font-weight: 600; color: #495057; width: 150px; border-bottom: 1px solid #eeeeee;">Phone</td>
                  <td style="padding: 10px 14px; color: #000000; border-bottom: 1px solid #eeeeee;">
                    <a href="tel:${body.phone}" style="color: #000000; text-decoration: none;">${body.phone}</a>
                  </td>
                </tr>
                ` : ''}
                <tr>
                  <td style="padding: 10px 14px; font-weight: 600; color: #495057; width: 150px; border-bottom: 1px solid #eeeeee;">Relationship</td>
                  <td style="padding: 10px 14px; color: #000000; border-bottom: 1px solid #eeeeee;">${relationshipDisplay}</td>
                </tr>
                ${body.preferredLanguage ? `
                <tr>
                  <td style="padding: 10px 14px; font-weight: 600; color: #495057; width: 150px; border-bottom: 1px solid #eeeeee;">Preferred Language</td>
                  <td style="padding: 10px 14px; color: #000000; border-bottom: 1px solid #eeeeee;">${body.preferredLanguage}</td>
                </tr>
                ` : ''}
                ${body.paymentMethod ? `
                <tr>
                  <td style="padding: 10px 14px; font-weight: 600; color: #495057; width: 150px; border-bottom: 1px solid #eeeeee;">Payment Method</td>
                  <td style="padding: 10px 14px; color: #000000; border-bottom: 1px solid #eeeeee;">${body.paymentMethod}${body.paymentMethodOther ? ` (${body.paymentMethodOther})` : ''}</td>
                </tr>
                ` : ''}
                <tr>
                  <td style="padding: 10px 14px; font-weight: 600; color: #495057; width: 150px;">Authorization Agreed</td>
                  <td style="padding: 10px 14px; color: #059669; font-weight: 700;">${body.confirmationAgreed ? '✅ Confirmed by registrant' : 'Not recorded'}</td>
                </tr>
              </tbody>
            </table>

            <!-- Student(s) Heading -->
            <h2 style="font-size: 17px; line-height: 24px; font-family: 'Helvetica', Arial, sans-serif; font-weight: 600; text-decoration: none; color: #000000; text-align: left; margin: 28px 0 12px; border-bottom: 1px solid #e5e5e5; padding-bottom: 8px;">
              Registered Student(s) — ${body.students.length}
            </h2>

            ${studentsHtml}

            <!-- Button to reply -->
            <table align="center" style="width: 100%; border-collapse: collapse; text-align: center; margin: 30px 0 10px;">
              <tbody>
                <tr>
                  <td align="center">
                    <a href="mailto:${body.email}?subject=Regarding%20your%20Avenir%20Souriant%20Course%20Registration" target="_blank" style="background-color: #000000; font-size: 15px; line-height: 22px; font-family: 'Helvetica', Arial, sans-serif; font-weight: normal; text-decoration: none; padding: 12px 25px; color: #ffffff; border-radius: 4px; display: inline-block; mso-padding-alt: 0;">
                      <!--[if mso]>
                      <i style="letter-spacing: 25px; mso-font-width: -100%; mso-text-raise: 30pt;">&nbsp;</i>
                      <![endif]-->
                      <span style="mso-text-raise: 15pt; color: #ffffff;">Reply to ${body.email}</span>
                      <!--[if mso]>
                      <i style="letter-spacing: 25px; mso-font-width: -100%;">&nbsp;</i>
                      <![endif]-->
                    </a>
                  </td>
                </tr>
              </tbody>
            </table>

          </td>
        </tr>
      </tbody>
    </table>
    <!-- End single column section -->

    <!-- Start footer -->
    <table align="center" style="text-align: center; vertical-align: top; width: 600px; max-width: 600px; background-color: #000000;" width="600">
      <tbody>
        <tr>
          <td style="width: 596px; vertical-align: top; padding-left: 30px; padding-right: 30px; padding-top: 25px; padding-bottom: 25px;" width="596">
            <p style="font-size: 13px; line-height: 20px; font-family: 'Helvetica', Arial, sans-serif; font-weight: 400; text-decoration: none; color: #ffffff; margin: 0;">
              Avenir Souriant Website Administration System
            </p>
          </td>
        </tr>
      </tbody>
    </table>
    <!-- End footer -->

  </div>

  </body>
</html>
  `;
}

/**
 * 3. Notification Email for General Contact Form Submissions
 * Designed strictly following free-html-email-template
 */
export function generateAdminContactEmail(body: ContactBody): string {
  body = safe(body);
  return `<!-- Free to use, HTML email template designed & built by FullSphere. Learn more about us at www.fullsphere.co.uk -->

<!DOCTYPE HTML PUBLIC "-//W3C//DTD XHTML 1.0 Transitional //EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">

<head>

  <!--[if gte mso 9]>
  <xml>
    <o:OfficeDocumentSettings>
      <o:AllowPNG/>
      <o:PixelsPerInch>96</o:PixelsPerInch>
    </o:OfficeDocumentSettings>
  </xml>
  <![endif]-->

  <meta http-equiv="Content-Type" content="text/html; charset=UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="x-apple-disable-message-reformatting">
  <!--[if !mso]><!--><meta http-equiv="X-UA-Compatible" content="IE=edge"><!--<![endif]-->

  <title>New Contact Message — ${body.name}</title>

  <!-- Start stylesheet -->
  <style type="text/css">
    a,a[href],a:hover, a:link, a:visited {
      text-decoration: none!important;
      color: #0000EE;
    }
    .link {
      text-decoration: underline!important;
    }
    p, p:visited {
      font-size:15px;
      line-height:24px;
      font-family:'Helvetica', Arial, sans-serif;
      font-weight:300;
      text-decoration:none;
      color: #000000;
    }
    h1 {
      font-size:22px;
      line-height:28px;
      font-family:'Helvetica', Arial, sans-serif;
      font-weight:normal;
      text-decoration:none;
      color: #000000;
    }
    .ExternalClass p, .ExternalClass span, .ExternalClass font, .ExternalClass td {line-height: 100%;}
    .ExternalClass {width: 100%;}
  </style>
  <!-- End stylesheet -->

</head>

  <body style="text-align: center; margin: 0; padding-top: 10px; padding-bottom: 10px; padding-left: 0; padding-right: 0; -webkit-text-size-adjust: 100%;background-color: #f2f4f6; color: #000000" align="center">
  
  <div style="text-align: center;">

    <!-- Start container for logo -->
    <table align="center" style="text-align: center; vertical-align: top; width: 600px; max-width: 600px; background-color: #ffffff;" width="600">
      <tbody>
        <tr>
          <td style="width: 596px; vertical-align: top; padding-left: 0; padding-right: 0; padding-top: 25px; padding-bottom: 20px;" width="596">
            <a href="https://avenirsouriant.com" target="_blank" style="text-decoration: none;">
              <img style="width: 180px; max-width: 180px; height: auto; text-align: center;" alt="Avenir Souriant" src="cid:as-logo" align="center" width="180">
            </a>
          </td>
        </tr>
      </tbody>
    </table>
    <!-- End container for logo -->

    <!-- Start single column section -->
    <table align="center" style="text-align: center; vertical-align: top; width: 600px; max-width: 600px; background-color: #ffffff;" width="600">
      <tbody>
        <tr>
          <td style="width: 596px; vertical-align: top; padding-left: 30px; padding-right: 30px; padding-top: 10px; padding-bottom: 40px;" width="596">

            <h1 style="font-size: 22px; line-height: 28px; font-family: 'Helvetica', Arial, sans-serif; font-weight: 600; text-decoration: none; color: #000000; margin: 0 0 16px; text-align: left;">
              New Contact Message
            </h1>

            <p style="font-size: 15px; line-height: 24px; font-family: 'Helvetica', Arial, sans-serif; font-weight: 400; text-decoration: none; color: #555555; text-align: left; margin: 0 0 24px;">
              You have received a new contact inquiry through the website.
            </p>

            <table align="center" style="width: 100%; border-collapse: collapse; text-align: left; font-family: 'Helvetica', Arial, sans-serif; font-size: 14px; margin-bottom: 24px; border: 1px solid #e5e5e5; background-color: #ffffff;">
              <tbody>
                <tr>
                  <td style="padding: 10px 14px; font-weight: 600; color: #495057; width: 130px; border-bottom: 1px solid #eeeeee;">Name</td>
                  <td style="padding: 10px 14px; color: #000000; border-bottom: 1px solid #eeeeee;">${body.name}</td>
                </tr>
                <tr>
                  <td style="padding: 10px 14px; font-weight: 600; color: #495057; width: 130px; border-bottom: 1px solid #eeeeee;">Email</td>
                  <td style="padding: 10px 14px; color: #000000; border-bottom: 1px solid #eeeeee;">
                    <a href="mailto:${body.email}" style="color: #0000EE; text-decoration: underline;">${body.email}</a>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 10px 14px; font-weight: 600; color: #495057; width: 130px; border-bottom: 1px solid #eeeeee;">Phone</td>
                  <td style="padding: 10px 14px; color: #000000; border-bottom: 1px solid #eeeeee;">
                    <a href="tel:${body.phone}" style="color: #000000; text-decoration: none;">${body.phone}</a>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 10px 14px; font-weight: 600; color: #495057; width: 130px; vertical-align: top;">Comment</td>
                  <td style="padding: 10px 14px; color: #000000; line-height: 22px;">
                    ${body.comment ? body.comment.replace(/\n/g, '<br />') : '<em style="color: #999999;">No comment provided</em>'}
                  </td>
                </tr>
              </tbody>
            </table>

            <!-- Button -->
            <table align="center" style="width: 100%; border-collapse: collapse; text-align: center; margin: 30px 0 10px;">
              <tbody>
                <tr>
                  <td align="center">
                    <a href="mailto:${body.email}?subject=Regarding%20your%20inquiry%20to%20Avenir%20Souriant" target="_blank" style="background-color: #000000; font-size: 15px; line-height: 22px; font-family: 'Helvetica', Arial, sans-serif; font-weight: normal; text-decoration: none; padding: 12px 25px; color: #ffffff; border-radius: 4px; display: inline-block; mso-padding-alt: 0;">
                      <!--[if mso]>
                      <i style="letter-spacing: 25px; mso-font-width: -100%; mso-text-raise: 30pt;">&nbsp;</i>
                      <![endif]-->
                      <span style="mso-text-raise: 15pt; color: #ffffff;">Reply to ${body.name}</span>
                      <!--[if mso]>
                      <i style="letter-spacing: 25px; mso-font-width: -100%;">&nbsp;</i>
                      <![endif]-->
                    </a>
                  </td>
                </tr>
              </tbody>
            </table>

          </td>
        </tr>
      </tbody>
    </table>
    <!-- End single column section -->

    <!-- Start footer -->
    <table align="center" style="text-align: center; vertical-align: top; width: 600px; max-width: 600px; background-color: #000000;" width="600">
      <tbody>
        <tr>
          <td style="width: 596px; vertical-align: top; padding-left: 30px; padding-right: 30px; padding-top: 25px; padding-bottom: 25px;" width="596">
            <p style="font-size: 13px; line-height: 20px; font-family: 'Helvetica', Arial, sans-serif; font-weight: 400; text-decoration: none; color: #ffffff; margin: 0;">
              Avenir Souriant Website Administration System
            </p>
          </td>
        </tr>
      </tbody>
    </table>
    <!-- End footer -->

  </div>

  </body>
</html>
  `;
}
