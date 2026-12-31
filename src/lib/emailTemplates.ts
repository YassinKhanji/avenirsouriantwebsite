import { frame } from './mailFrame';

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
    <table align="center" style="width: 100%; border-collapse: collapse; text-align: left; table-layout: fixed; word-break: break-word; font-family: 'Helvetica', Arial, sans-serif; font-size: 14px; margin-bottom: 16px; border: 1px solid #d5dfd8; background-color: #ffffff;">
      <tbody>
        <tr style="background-color: #eef5ee;">
          <td colspan="2" style="padding: 10px 14px; font-weight: 600; color: #0b3a31; border-bottom: 1px solid #d5dfd8; font-size: 15px;">
            Student ${index + 1}: ${student.fullName}
          </td>
        </tr>
        <tr>
          <td style="padding: 10px 14px; font-weight: 600; color: #52706a; width: 36%; border-bottom: 1px solid #e6ece7;">Full Name</td>
          <td style="padding: 10px 14px; font-weight: 700; color: #0b3a31; border-bottom: 1px solid #e6ece7;">${student.fullName}</td>
        </tr>
        <tr>
          <td style="padding: 10px 14px; font-weight: 600; color: #52706a; width: 36%; border-bottom: 1px solid #e6ece7;">Selected Course</td>
          <td style="padding: 10px 14px; font-weight: 600; color: #0b3a31; border-bottom: 1px solid #e6ece7;">${coursesDisplay}</td>
        </tr>
        ${student.assignedSession ? `
        <tr>
          <td style="padding: 10px 14px; font-weight: 600; color: #52706a; width: 36%; border-bottom: 1px solid #e6ece7;">Assigned Session</td>
          <td style="padding: 10px 14px; color: #0b4a3e; font-weight: 700; border-bottom: 1px solid #e6ece7;">${student.assignedSession}</td>
        </tr>
        ` : ''}
        <tr>
          <td style="padding: 10px 14px; font-weight: 600; color: #52706a; width: 36%; border-bottom: 1px solid #e6ece7;">Date of Birth</td>
          <td style="padding: 10px 14px; color: #0b3a31; border-bottom: 1px solid #e6ece7;">${formattedDob}</td>
        </tr>
        <tr>
          <td style="padding: 10px 14px; font-weight: 600; color: #52706a; width: 36%; border-bottom: 1px solid #e6ece7;">Gender</td>
          <td style="padding: 10px 14px; color: #0b3a31; border-bottom: 1px solid #e6ece7;">${student.gender}</td>
        </tr>
        ${educationDisplay ? `
        <tr>
          <td style="padding: 10px 14px; font-weight: 600; color: #52706a; width: 36%;">${educationLabel}</td>
          <td style="padding: 10px 14px; color: #0b3a31;">${educationDisplay}</td>
        </tr>
        ` : ''}
      </tbody>
    </table>
  `;
  }).join('');

  return frame('Registration Confirmation', `

            <p style="font-size: 15px; line-height: 24px; font-family: 'Helvetica', Arial, sans-serif; font-weight: 400; text-decoration: none; color: #0b3a31; text-align: left; margin: 0 0 12px;">
              Dear ${recipientGreetingName},
            </p>

            <p style="font-size: 15px; line-height: 24px; font-family: 'Helvetica', Arial, sans-serif; font-weight: 400; text-decoration: none; color: #2f4f48; text-align: left; margin: 0 0 16px;">
              Thank you for registering with <strong>Avenir Souriant</strong>. We have received your registration information. Our team will contact you with confirmation and payment details.
            </p>

            <table align="center" style="width: 100%; border-collapse: collapse; text-align: left; table-layout: fixed; word-break: break-word; margin: 0 0 20px; background-color: #fff0cf; border-left: 4px solid #ffab1f;">
              <tbody>
                <tr>
                  <td style="padding: 12px 16px;">
                    <p style="font-size: 13px; line-height: 20px; font-family: 'Helvetica', Arial, sans-serif; font-weight: 500; color: #0b4a3e; margin: 0;">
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
            <table align="center" style="width: 100%; border-collapse: collapse; text-align: left; table-layout: fixed; word-break: break-word; margin: 0 0 24px;">
              <tbody>
                <tr>
                  <td style="background-color: #fff5eb; border-left: 4px solid #ff9f43; padding: 18px 20px;">
                    <p style="font-size: 16px; line-height: 24px; font-family: 'Helvetica', Arial, sans-serif; font-weight: 700; color: #0b3a31; margin: 0 0 10px;">
                      📅 Your Fit Assessment Appointment
                    </p>
                    <p style="font-size: 14px; line-height: 22px; font-family: 'Helvetica', Arial, sans-serif; font-weight: 400; color: #0b3a31; margin: 0 0 10px;">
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
                    <div style="margin: 12px 0 8px; background-color: #eef5ee; border-left: 3px solid #ff9f43; padding: 10px 14px; border-radius: 4px;">
                      <p style="font-size: 13px; line-height: 20px; color: #2f4f48; margin: 0;">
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
            <table align="center" style="width: 100%; border-collapse: collapse; text-align: left; table-layout: fixed; word-break: break-word; margin: 0 0 24px;">
              <tbody>
                <tr>
                  <td style="background-color: #eef5ee; border-left: 4px solid #0b3a31; padding: 16px 20px;">
                    <p style="font-size: 15px; line-height: 24px; font-family: 'Helvetica', Arial, sans-serif; font-weight: 400; color: #0b3a31; margin: 0;">
                      Our administrative team is currently reviewing your registration details. <strong>You should hear from us within the next 24 hours</strong> to finalize your schedule, confirm class placement, and complete enrollment.
                    </p>
                  </td>
                </tr>
              </tbody>
            </table>`}

            <!-- Student(s) Heading -->
            <h2 style="font-size: 17px; line-height: 24px; font-family: 'Helvetica', Arial, sans-serif; font-weight: 600; text-decoration: none; color: #0b3a31; text-align: left; margin: 24px 0 12px; border-bottom: 1px solid #d5dfd8; padding-bottom: 8px;">
              Student Information (${body.students.length})
            </h2>

            ${studentsHtml}

            <!-- Guardian / Registrant Details Heading -->
            <h2 style="font-size: 17px; line-height: 24px; font-family: 'Helvetica', Arial, sans-serif; font-weight: 600; text-decoration: none; color: #0b3a31; text-align: left; margin: 28px 0 12px; border-bottom: 1px solid #d5dfd8; padding-bottom: 8px;">
              ${isAdultSelf ? 'Registrant Information' : 'Guardian Information'}
            </h2>

            <table align="center" style="width: 100%; border-collapse: collapse; text-align: left; table-layout: fixed; word-break: break-word; font-family: 'Helvetica', Arial, sans-serif; font-size: 14px; margin-bottom: 24px; border: 1px solid #d5dfd8; background-color: #ffffff;">
              <tbody>
                <tr>
                  <td style="padding: 10px 14px; font-weight: 600; color: #52706a; width: 36%; border-bottom: 1px solid #e6ece7;">Registration Type</td>
                  <td style="padding: 10px 14px; color: #0b3a31; font-weight: 700; border-bottom: 1px solid #e6ece7;">${pathwayLabel}</td>
                </tr>
                ${!isAdultSelf ? `
                <tr>
                  <td style="padding: 10px 14px; font-weight: 600; color: #52706a; width: 36%; border-bottom: 1px solid #e6ece7;">Full Name</td>
                  <td style="padding: 10px 14px; color: #0b3a31; border-bottom: 1px solid #e6ece7;">${body.guardianName || ''}</td>
                </tr>
                ` : ''}
                <tr>
                  <td style="padding: 10px 14px; font-weight: 600; color: #52706a; width: 36%; border-bottom: 1px solid #e6ece7;">Email</td>
                  <td style="padding: 10px 14px; color: #0b3a31; border-bottom: 1px solid #e6ece7;">
                    <a href="mailto:${body.email}" style="color: #0b4a3e; text-decoration: underline;">${body.email}</a>
                  </td>
                </tr>
                ${body.phone ? `
                <tr>
                  <td style="padding: 10px 14px; font-weight: 600; color: #52706a; width: 36%; border-bottom: 1px solid #e6ece7;">Phone</td>
                  <td style="padding: 10px 14px; color: #0b3a31; border-bottom: 1px solid #e6ece7;">${body.phone}</td>
                </tr>
                ` : ''}
                <tr>
                  <td style="padding: 10px 14px; font-weight: 600; color: #52706a; width: 36%; border-bottom: 1px solid #e6ece7;">Relationship</td>
                  <td style="padding: 10px 14px; color: #0b3a31; border-bottom: 1px solid #e6ece7;">${relationshipDisplay}</td>
                </tr>
                ${body.preferredLanguage ? `
                <tr>
                  <td style="padding: 10px 14px; font-weight: 600; color: #52706a; width: 36%; border-bottom: 1px solid #e6ece7;">Preferred Language</td>
                  <td style="padding: 10px 14px; color: #0b3a31; border-bottom: 1px solid #e6ece7;">${body.preferredLanguage}</td>
                </tr>
                ` : ''}
                ${body.paymentMethod ? `
                <tr>
                  <td style="padding: 10px 14px; font-weight: 600; color: #52706a; width: 36%;">Payment Method</td>
                  <td style="padding: 10px 14px; color: #0b3a31;">${body.paymentMethod}${body.paymentMethodOther ? ` (${body.paymentMethodOther})` : ''}</td>
                </tr>
                ` : ''}
              </tbody>
            </table>

            <!-- Button -->
            <table align="center" style="width: 100%; border-collapse: collapse; text-align: center; margin: 30px 0 10px;">
              <tbody>
                <tr>
                  <td align="center">
                    <a href="https://avenirsouriant.com" target="_blank" style="background-color: #0b4a3e; font-size: 15px; line-height: 22px; font-family: 'Helvetica', Arial, sans-serif; font-weight: normal; text-decoration: none; padding: 12px 25px; color: #ffffff; border-radius: 24px; display: inline-block; mso-padding-alt: 0;">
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

`, `<strong>Avenir Souriant</strong><br>Empowering Youth &amp; Building Futures<br><a target="_blank" style="color:#ffffff" href="https://avenirsouriant.com">www.avenirsouriant.com</a><br><br><span style="font-size:12px;line-height:18px;color:#cfe3da">This is an automated confirmation of your course registration sent to ${body.email}.<br>Have questions? Contact us at <a style="color:#ffffff" href="mailto:administration@avenirsouriant.com">administration@avenirsouriant.com</a></span>`);
}

/**
 * 2. Notification Email sent to Administration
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
    <table align="center" style="width: 100%; border-collapse: collapse; text-align: left; table-layout: fixed; word-break: break-word; font-family: 'Helvetica', Arial, sans-serif; font-size: 14px; margin-bottom: 16px; border: 1px solid #d5dfd8; background-color: #ffffff;">
      <tbody>
        <tr style="background-color: #eef5ee;">
          <td colspan="2" style="padding: 10px 14px; font-weight: 600; color: #0b3a31; border-bottom: 1px solid #d5dfd8; font-size: 15px;">
            Student ${index + 1}: ${student.fullName}
          </td>
        </tr>
        <tr>
          <td style="padding: 10px 14px; font-weight: 600; color: #52706a; width: 36%; border-bottom: 1px solid #e6ece7;">Full Name</td>
          <td style="padding: 10px 14px; font-weight: 700; color: #0b3a31; border-bottom: 1px solid #e6ece7;">${student.fullName}</td>
        </tr>
        <tr>
          <td style="padding: 10px 14px; font-weight: 600; color: #52706a; width: 36%; border-bottom: 1px solid #e6ece7;">Course</td>
          <td style="padding: 10px 14px; font-weight: 600; color: #0b3a31; border-bottom: 1px solid #e6ece7;">${coursesDisplay}</td>
        </tr>
        ${student.assignedSession ? `
        <tr>
          <td style="padding: 10px 14px; font-weight: 600; color: #52706a; width: 36%; border-bottom: 1px solid #e6ece7;">Assigned Session</td>
          <td style="padding: 10px 14px; color: #0b4a3e; font-weight: 700; border-bottom: 1px solid #e6ece7;">${student.assignedSession}</td>
        </tr>
        ` : ''}
        <tr>
          <td style="padding: 10px 14px; font-weight: 600; color: #52706a; width: 36%; border-bottom: 1px solid #e6ece7;">Date of Birth</td>
          <td style="padding: 10px 14px; color: #0b3a31; border-bottom: 1px solid #e6ece7;">${formattedDob}</td>
        </tr>
        <tr>
          <td style="padding: 10px 14px; font-weight: 600; color: #52706a; width: 36%; border-bottom: 1px solid #e6ece7;">Gender</td>
          <td style="padding: 10px 14px; color: #0b3a31; border-bottom: 1px solid #e6ece7;">${student.gender}</td>
        </tr>
        ${educationDisplay ? `
        <tr>
          <td style="padding: 10px 14px; font-weight: 600; color: #52706a; width: 36%;">${educationLabel}</td>
          <td style="padding: 10px 14px; color: #0b3a31;">${educationDisplay}</td>
        </tr>
        ` : ''}
      </tbody>
    </table>
  `;
  }).join('');

  return frame('New Course Registration', `

            <!-- PROMINENT AT-A-GLANCE SUMMARY -->
            <table align="center" style="width: 100%; border-collapse: collapse; text-align: left; table-layout: fixed; word-break: break-word; margin: 0 0 20px; background-color: #eef5ee; border: 1px solid #e2e8f0; border-radius: 6px;">
              <tbody>
                <tr>
                  <td style="padding: 14px 16px;">
                    <p style="font-size: 15px; line-height: 22px; font-family: 'Helvetica', Arial, sans-serif; font-weight: 700; color: #1e293b; margin: 0 0 8px;">
                      📋 Registration Overview
                    </p>
                    <p style="font-size: 14px; line-height: 20px; font-family: 'Helvetica', Arial, sans-serif; color: #334155; margin: 0 0 6px;">
                      <strong>Pathway:</strong> <span style="background-color: #dff1e8; color: #0b4a3e; padding: 2px 8px; border-radius: 4px; font-weight: 700;">${pathwayLabel}</span>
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
            <table align="center" style="width: 100%; border-collapse: collapse; text-align: left; table-layout: fixed; word-break: break-word; margin: 0 0 24px;">
              <tbody>
                <tr>
                  <td style="background-color: #fff5eb; border-left: 4px solid #ff9f43; padding: 18px 20px;">
                    <p style="font-size: 16px; line-height: 24px; font-family: 'Helvetica', Arial, sans-serif; font-weight: 700; color: #0b3a31; margin: 0 0 8px;">
                      📅 Fit Assessment Appointment Booked
                    </p>
                    <p style="font-size: 14px; line-height: 22px; font-family: 'Helvetica', Arial, sans-serif; font-weight: 400; color: #0b3a31; margin: 0 0 6px;">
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
            <h2 style="font-size: 17px; line-height: 24px; font-family: 'Helvetica', Arial, sans-serif; font-weight: 600; text-decoration: none; color: #0b3a31; text-align: left; margin: 0 0 12px; border-bottom: 1px solid #d5dfd8; padding-bottom: 8px;">
              ${isAdultSelf ? 'Registrant Details' : 'Guardian Details'}
            </h2>

            <table align="center" style="width: 100%; border-collapse: collapse; text-align: left; table-layout: fixed; word-break: break-word; font-family: 'Helvetica', Arial, sans-serif; font-size: 14px; margin-bottom: 24px; border: 1px solid #d5dfd8; background-color: #ffffff;">
              <tbody>
                <tr>
                  <td style="padding: 10px 14px; font-weight: 600; color: #52706a; width: 36%; border-bottom: 1px solid #e6ece7;">Registration Type</td>
                  <td style="padding: 10px 14px; color: #0b3a31; font-weight: 700; border-bottom: 1px solid #e6ece7;">${pathwayLabel}</td>
                </tr>
                <tr>
                  <td style="padding: 10px 14px; font-weight: 600; color: #52706a; width: 36%; border-bottom: 1px solid #e6ece7;">Full Name</td>
                  <td style="padding: 10px 14px; color: #0b3a31; border-bottom: 1px solid #e6ece7;">${subjectName}</td>
                </tr>
                <tr>
                  <td style="padding: 10px 14px; font-weight: 600; color: #52706a; width: 36%; border-bottom: 1px solid #e6ece7;">Email</td>
                  <td style="padding: 10px 14px; color: #0b3a31; border-bottom: 1px solid #e6ece7;">
                    <a href="mailto:${body.email}" style="color: #0b4a3e; text-decoration: underline;">${body.email}</a>
                  </td>
                </tr>
                ${body.phone ? `
                <tr>
                  <td style="padding: 10px 14px; font-weight: 600; color: #52706a; width: 36%; border-bottom: 1px solid #e6ece7;">Phone</td>
                  <td style="padding: 10px 14px; color: #0b3a31; border-bottom: 1px solid #e6ece7;">
                    <a href="tel:${body.phone}" style="color: #0b3a31; text-decoration: none;">${body.phone}</a>
                  </td>
                </tr>
                ` : ''}
                <tr>
                  <td style="padding: 10px 14px; font-weight: 600; color: #52706a; width: 36%; border-bottom: 1px solid #e6ece7;">Relationship</td>
                  <td style="padding: 10px 14px; color: #0b3a31; border-bottom: 1px solid #e6ece7;">${relationshipDisplay}</td>
                </tr>
                ${body.preferredLanguage ? `
                <tr>
                  <td style="padding: 10px 14px; font-weight: 600; color: #52706a; width: 36%; border-bottom: 1px solid #e6ece7;">Preferred Language</td>
                  <td style="padding: 10px 14px; color: #0b3a31; border-bottom: 1px solid #e6ece7;">${body.preferredLanguage}</td>
                </tr>
                ` : ''}
                ${body.paymentMethod ? `
                <tr>
                  <td style="padding: 10px 14px; font-weight: 600; color: #52706a; width: 36%; border-bottom: 1px solid #e6ece7;">Payment Method</td>
                  <td style="padding: 10px 14px; color: #0b3a31; border-bottom: 1px solid #e6ece7;">${body.paymentMethod}${body.paymentMethodOther ? ` (${body.paymentMethodOther})` : ''}</td>
                </tr>
                ` : ''}
                <tr>
                  <td style="padding: 10px 14px; font-weight: 600; color: #52706a; width: 36%;">Authorization Agreed</td>
                  <td style="padding: 10px 14px; color: #059669; font-weight: 700;">${body.confirmationAgreed ? '✅ Confirmed by registrant' : 'Not recorded'}</td>
                </tr>
              </tbody>
            </table>

            <!-- Student(s) Heading -->
            <h2 style="font-size: 17px; line-height: 24px; font-family: 'Helvetica', Arial, sans-serif; font-weight: 600; text-decoration: none; color: #0b3a31; text-align: left; margin: 28px 0 12px; border-bottom: 1px solid #d5dfd8; padding-bottom: 8px;">
              Registered Student(s) — ${body.students.length}
            </h2>

            ${studentsHtml}

            <!-- Button to reply -->
            <table align="center" style="width: 100%; border-collapse: collapse; text-align: center; margin: 30px 0 10px;">
              <tbody>
                <tr>
                  <td align="center">
                    <a href="mailto:${body.email}?subject=Regarding%20your%20Avenir%20Souriant%20Course%20Registration" target="_blank" style="background-color: #0b4a3e; font-size: 15px; line-height: 22px; font-family: 'Helvetica', Arial, sans-serif; font-weight: normal; text-decoration: none; padding: 12px 25px; color: #ffffff; border-radius: 24px; display: inline-block; mso-padding-alt: 0;">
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

`, 'Avenir Souriant Website Administration System');
}

/**
 * 3. Notification Email for General Contact Form Submissions
 */
export function generateAdminContactEmail(body: ContactBody): string {
  body = safe(body);
  return frame('New Contact Message', `

            <p style="font-size: 15px; line-height: 24px; font-family: 'Helvetica', Arial, sans-serif; font-weight: 400; text-decoration: none; color: #2f4f48; text-align: left; margin: 0 0 24px;">
              You have received a new contact inquiry through the website.
            </p>

            <table align="center" style="width: 100%; border-collapse: collapse; text-align: left; table-layout: fixed; word-break: break-word; font-family: 'Helvetica', Arial, sans-serif; font-size: 14px; margin-bottom: 24px; border: 1px solid #d5dfd8; background-color: #ffffff;">
              <tbody>
                <tr>
                  <td style="padding: 10px 14px; font-weight: 600; color: #52706a; width: 36%; border-bottom: 1px solid #e6ece7;">Name</td>
                  <td style="padding: 10px 14px; color: #0b3a31; border-bottom: 1px solid #e6ece7;">${body.name}</td>
                </tr>
                <tr>
                  <td style="padding: 10px 14px; font-weight: 600; color: #52706a; width: 36%; border-bottom: 1px solid #e6ece7;">Email</td>
                  <td style="padding: 10px 14px; color: #0b3a31; border-bottom: 1px solid #e6ece7;">
                    <a href="mailto:${body.email}" style="color: #0b4a3e; text-decoration: underline;">${body.email}</a>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 10px 14px; font-weight: 600; color: #52706a; width: 36%; border-bottom: 1px solid #e6ece7;">Phone</td>
                  <td style="padding: 10px 14px; color: #0b3a31; border-bottom: 1px solid #e6ece7;">
                    <a href="tel:${body.phone}" style="color: #0b3a31; text-decoration: none;">${body.phone}</a>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 10px 14px; font-weight: 600; color: #52706a; width: 36%; vertical-align: top;">Comment</td>
                  <td style="padding: 10px 14px; color: #0b3a31; line-height: 22px;">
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
                    <a href="mailto:${body.email}?subject=Regarding%20your%20inquiry%20to%20Avenir%20Souriant" target="_blank" style="background-color: #0b4a3e; font-size: 15px; line-height: 22px; font-family: 'Helvetica', Arial, sans-serif; font-weight: normal; text-decoration: none; padding: 12px 25px; color: #ffffff; border-radius: 24px; display: inline-block; mso-padding-alt: 0;">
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

`, 'Avenir Souriant Website Administration System');
}
