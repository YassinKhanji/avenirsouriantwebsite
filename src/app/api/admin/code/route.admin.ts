import { json, route } from '@/server/http';
import { checkAuthenticator } from '@/server/admin/auth';
import { digits } from '@/server/input';

/** The six digits of the authenticator app, at the first set-up and later. */
export const POST = route(async (req, input) => {
  const cookies = await checkAuthenticator(req, digits(input, 'code'));
  const res = json({ ok: true });
  for (const c of cookies) res.headers.append('Set-Cookie', c);
  return res;
});
