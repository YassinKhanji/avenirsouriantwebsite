import 'server-only';
import { rows, type Db } from './db';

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
