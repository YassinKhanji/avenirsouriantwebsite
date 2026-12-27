import { requireFamily } from '@/server/familyAuth';
import { route } from '@/server/http';
import { recordPayment, startPayment } from '@/server/pay';

/** `{}`: the address of Stripe's page for what the family owes. `{ session }`: back from it, `{ paid }` says whether it is written. */
export const POST = route(async (req, input) => {
  const account = await requireFamily(req);
  if (typeof input.session === 'string') return { paid: await recordPayment(input.session, account.id) };
  return { url: await startPayment(account, process.env.SITE_ORIGIN || new URL(req.headers.get('origin')!).origin) };
});
