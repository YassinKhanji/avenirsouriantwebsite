import { rows } from '@/server/db';
import { requireFamily } from '@/server/familyAuth';
import { Refusal, route } from '@/server/http';
import { id } from '@/server/input';

/** Takes back a registration the centre has not placed yet. Leaving a class goes through the centre. */
export const POST = route(async (req, input) => {
  const account = await requireFamily(req);
  const done = await rows(
    "update centre.registrations set status = 'withdrawn', updated_at = now() where id = $1 and account_id = $2 and status in ('new', 'contacted', 'waitlist') returning id", [id(input), account.id]);
  if (!done.length) throw new Refusal(409, 'closed');
});
