import { calculateAge } from '@/lib/coursesConfig';
import { rows, tx } from '@/server/db';
import { requireFamily } from '@/server/familyAuth';
import { Refusal, route } from '@/server/http';
import { date, flag, id, oneOf, text } from '@/server/input';
import { studentFor } from '@/server/registrations';

/** Adds a learner (the person themself, or a child), or corrects one. Once in a class, only the centre corrects. */
export const POST = route(async (req, input) => {
  const account = await requireFamily(req);
  const [name, born, gender, isSelf] = [text(input, 'fullName', 120), date(input, 'dateOfBirth'), oneOf(input, 'gender', ['female', 'male']), flag(input, 'isSelf')];
  const age = calculateAge(born);
  if (age === null || age > 110) throw new Refusal(400, 'invalid:dateOfBirth');
  if (isSelf && age < 18) throw new Refusal(400, 'needs_parent');
  if (input.id === undefined) {
    return { id: await tx(async (db) => {
      const [n] = await rows<{ all: number; self: number }>('select count(*) as all, count(*) filter (where is_self) as self from centre.students where account_id = $1 and deleted_at is null', [account.id], db);
      if (n.all >= 15) throw new Refusal(409, 'too_many');
      if (isSelf && n.self) throw new Refusal(409, 'already_added');
      return studentFor(db, account.id, name, born, gender, isSelf);
    }) };
  }
  const key = id(input);
  const [found] = await rows<{ placed: boolean }>(
    'select exists (select 1 from centre.enrolments e where e.student_id = s.id) as placed from centre.students s where id = $1 and account_id = $2 and deleted_at is null', [key, account.id]);
  if (!found) throw new Refusal(404, 'not_found');
  if (found.placed) throw new Refusal(409, 'ask_centre');
  await rows('update centre.students set full_name = $3, date_of_birth = $4, gender = $5, is_self = $6 where id = $1 and account_id = $2', [key, account.id, name, born, gender, isSelf]);
  return { id: key };
});
