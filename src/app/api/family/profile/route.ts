import { route } from '@/server/http';
import { rows } from '@/server/db';
import { requireFamily } from '@/server/familyAuth';
import { oneOf, text } from '@/server/input';

export const POST = route(async (req, input) => {
  const account = await requireFamily(req);
  await rows('update centre.accounts set name = $2, phone = $3, language = $4 where id = $1',
    [account.id, text(input, 'name', 120), text(input, 'phone', 40, true), oneOf(input, 'language', ['en', 'fr', 'ar'])]);
});
