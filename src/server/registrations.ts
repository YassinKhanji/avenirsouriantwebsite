import 'server-only';
import type { ClassRequest } from '@/lib/classRequest';
import { rows, tx, type Db } from './db';

const LANG: Record<string, string> = { English: 'en', French: 'fr', Arabic: 'ar' };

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
