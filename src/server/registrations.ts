import 'server-only';
import type { RegistrationBody } from '@/lib/emailTemplates';
import type { ClassRequest } from '@/lib/classRequest';
import { rows, tx, type Db } from './db';

const LANG: Record<string, string> = { English: 'en', French: 'fr', Arabic: 'ar' };
const cut = (s: unknown, n: number) => (typeof s === 'string' ? s.trim().slice(0, n) : '');

/** The family's account, made when missing. What an existing family wrote about itself is never overwritten from a public form. */
export async function accountFor(db: Db, who: { email: string; name: string; phone: string; language: string }): Promise<string> {
  await rows(`insert into centre.accounts (email, name, phone, language) values ($1, $2, $3, $4) on conflict (email) do nothing`,
    [who.email, who.name, who.phone, who.language], db);
  return (await rows<{ id: string }>('select id from centre.accounts where email = $1', [who.email], db))[0].id;
}

export async function studentFor(db: Db, account: string, fullName: string, dateOfBirth: string | null, gender: string | null = null, isSelf = false): Promise<string> {
  await rows('select pg_advisory_xact_lock(hashtext($1))', [`student:${account}`], db);
  const [found] = await rows<{ id: string }>(
    'select id from centre.students where account_id = $1 and lower(full_name) = lower($2) and date_of_birth is not distinct from $3::date', [account, fullName, dateOfBirth], db);
  if (found) return found.id;
  return (await rows<{ id: string }>('insert into centre.students (account_id, full_name, date_of_birth, gender, is_self) values ($1, $2, $3, $4, $5) returning id', [account, fullName, dateOfBirth, gender, isSelf], db))[0].id;
}

/** Keeps one registration per student and course. Sending the same form again within a day changes nothing. Returns the account. */
export async function saveRegistration(body: RegistrationBody): Promise<string> {
  const email = cut(body.email, 254).toLowerCase();
  const adult = body.registrationPathway === 'adult' || body.relationship === 'Does not apply';
  const name = cut(adult ? body.students[0]?.fullName : body.guardianName, 120);
  const phone = cut(body.phone, 40);
  const language = LANG[body.preferredLanguage ?? ''] ?? 'fr';
  return tx(async (db) => {
    const account = await accountFor(db, { email, name, phone, language });
    for (const s of body.students.slice(0, 10)) {
      const born = /^\d{4}-\d{2}-\d{2}$/.test(s.dateOfBirth ?? '') && !Number.isNaN(Date.parse(s.dateOfBirth)) ? s.dateOfBirth : null;
      const student = await studentFor(db, account, cut(s.fullName, 120) || name, born, ['female', 'male'].find((g) => g === cut(s.gender, 20).toLowerCase()) ?? null, adult);
      const course = cut(s.courseId, 80);
      const title = cut(s.courseName || (Array.isArray(s.courses) ? s.courses.join(', ') : ''), 300) || 'Not chosen';
      const again = await rows(
        `select id from centre.registrations where account_id = $1 and student_id = $2 and course_id = $3 and course_title = $4 and created_at > now() - interval '1 day'`,
        [account, student, course, title], db);
      if (again.length) continue;
      const answers = {
        relationship: cut(body.relationshipOther || body.relationship, 80), gender: cut(s.gender, 20), session: cut(s.assignedSession, 120),
        education: cut([s.educationValue || s.currentGrade, s.educationOther].filter(Boolean).join(', '), 120),
        payment: cut(body.paymentMethodOther || body.paymentMethod, 80),
      };
      await rows(
        `insert into centre.registrations (source, account_id, student_id, contact_name, contact_email, contact_phone, language, course_id, course_title, answers)
         values ('website', $1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [account, student, name, email, phone, language, course, title, JSON.stringify(answers)], db);
    }
    return account;
  });
}

/** A request from /learn-arabic: it names no student, so the office adds the student when it places them. */
export async function saveClassRequest(r: ClassRequest): Promise<void> {
  const answers = Object.fromEntries(r.rows);
  const language = LANG[answers.Language] ?? 'fr';
  const email = (r.email ?? '').toLowerCase();
  await tx(async (db) => {
    const account = email && !r.suspicious ? await accountFor(db, { email, name: r.name, phone: '', language }) : null;
    await rows(
      `insert into centre.registrations (source, submission_id, account_id, contact_name, contact_email, contact_phone, language, course_id, course_title, answers)
       values ('learn-arabic', $1, $2, $3, $4, $5, $6, $7, $8, $9) on conflict (submission_id) do nothing`,
      [r.submissionId, account, r.name, email, r.phone ?? '', language, r.forChild ? '' : 'foundation-arabic-16-plus', answers.Course,
        JSON.stringify({ ...answers, ...(r.suspicious ? { 'Possible spam': 'Yes' } : {}) })], db);
  });
}
