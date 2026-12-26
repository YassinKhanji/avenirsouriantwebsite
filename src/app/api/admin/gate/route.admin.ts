import { json, route } from '@/server/http';
import { askCode, openGate } from '@/server/admin/gate';
import { email, oneOf, text } from '@/server/input';

/** Two calls: without `code`, a code is emailed (the same answer for any address); with it, this device gets its pass. */
export const POST = route(async (req, input) => {
  const address = email(input);
  if (input.code === undefined) return askCode(address, oneOf(input, 'language', ['en', 'fr', 'ar']), req);
  const pass = await openGate(address, text(input, 'code', 12).replace(/\D/g, ''));
  const res = json({ ok: true });
  res.headers.append('Set-Cookie', pass);
  return res;
});
