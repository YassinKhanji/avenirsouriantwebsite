import { calculateAge, checkCourseEligibility, getAssignedSession, getCourseById } from '@/lib/coursesConfig';
import { generateAdminRegistrationEmail, generateConfirmationEmail, type RegistrationBody } from '@/lib/emailTemplates';
import { courseName } from '@/lib/family/courses';
import { getRecipients, getTransporter } from '@/lib/mailer';
import { rows, tx } from '@/server/db';
import { requireFamily } from '@/server/familyAuth';
import { Refusal, fault, route } from '@/server/http';
import { id, text } from '@/server/input';

const RECEIVED = {
  fr: (who: string, what: string) => ({ subject: 'Inscription reçue — Avenir Souriant', text: `Nous avons bien reçu l’inscription de ${who} : ${what}.\n\nLe centre vous écrira pour confirmer la place. Suivez l’inscription dans votre compte : https://www.avenirsouriant.com/family/\n\nAvenir Souriant` }),
  ar: (who: string, what: string) => ({ subject: 'وصلنا تسجيلكم — المستقبل الباسم', text: `وصلنا تسجيل ${who}: ${what}.\n\nسيكتب لكم المركز لتأكيد المكان. تابعوا التسجيل في حسابكم: https://www.avenirsouriant.com/family/\n\nالمستقبل الباسم` }),
};

/** Registers one learner of the family in one course. The age and gender rules are the site's own (coursesConfig). */
export const POST = route(async (req, input) => {
  const account = await requireFamily(req);
  if (!account.name || !account.phone) throw new Refusal(409, 'profile_incomplete');
  const course = getCourseById(text(input, 'courseId', 80));
  if (!course?.isActive) throw new Refusal(404, 'not_found');
  const [s] = await rows<{ id: string; name: string; born: string | null; gender: string | null; self: boolean }>(
    'select id, full_name as name, date_of_birth as born, gender, is_self as self from centre.students where id = $1 and account_id = $2 and deleted_at is null', [id(input, 'studentId'), account.id]);
  if (!s) throw new Refusal(404, 'not_found');
  if (!s.born || !s.gender) throw new Refusal(409, 'profile_incomplete');
  const pathway = s.self ? 'adult' : 'parent';
  if (!checkCourseEligibility(course, { age: calculateAge(s.born), gender: s.gender, pathway }).eligible) throw new Refusal(409, 'not_eligible');
  const session = getAssignedSession(course, s.gender) ?? '';

  const registration = await tx(async (db) => {
    await rows('select pg_advisory_xact_lock(hashtext($1))', [`student:${account.id}`], db);
    const open = await rows("select 1 from centre.registrations where account_id = $1 and student_id = $2 and course_id = $3 and status not in ('declined', 'withdrawn')", [account.id, s.id, course.id], db);
    if (open.length) throw new Refusal(409, 'already_registered');
    const [made] = await rows<{ id: string }>(
      `insert into centre.registrations (source, account_id, student_id, contact_name, contact_email, contact_phone, language, course_id, course_title, answers)
       values ('website', $1, $2, $3, $4, $5, $6, $7, $8, $9) returning id`,
      [account.id, s.id, account.name, account.email, account.phone, account.language, course.id, course.name, JSON.stringify({ gender: s.gender, session })], db);
    return made;
  });

  // It is saved: an email that fails is logged, and the office still sees the registration on its site.
  const body: RegistrationBody = {
    type: 'registration', registrationPathway: pathway, guardianName: s.self ? undefined : account.name, email: account.email, phone: account.phone,
    relationship: s.self ? 'Does not apply' : 'Parent / guardian', preferredLanguage: { en: 'English', fr: 'French', ar: 'Arabic' }[account.language],
    students: [{ fullName: s.name, dateOfBirth: s.born, gender: s.gender, courses: [course.name], courseId: course.id, courseName: course.name, assignedSession: session || undefined }],
  };
  const { to, cc } = getRecipients();
  const from = `"Avenir Souriant" <${process.env.SMTP_USER}>`;
  const sent = await Promise.allSettled([
    (async () => getTransporter().sendMail({ from, to, cc, replyTo: account.email, subject: `New Registration — ${account.name} [Student: ${s.name}]`, html: generateAdminRegistrationEmail(body) }))(),
    (async () => getTransporter().sendMail({ from, to: account.email, replyTo: to, ...(account.language === 'en'
      ? { subject: 'Confirmation of Registration Receipt — Avenir Souriant', html: generateConfirmationEmail(body) }
      : RECEIVED[account.language](s.name, courseName(course.id, account.language, course.name))) }))(),
  ]);
  for (const r of sent) if (r.status === 'rejected') console.error('Registration email not sent:', fault(r.reason));
  return registration;
});
