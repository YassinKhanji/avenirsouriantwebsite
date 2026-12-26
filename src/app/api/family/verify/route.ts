import { json, route } from '@/server/http';
import { checkCode, signIn } from '@/server/familyAuth';
import { email, oneOf, text } from '@/server/input';

export const POST = route(async (_req, input) => {
  const address = email(input);
  await checkCode(address, text(input, 'code', 12).replace(/\D/g, ''));
  const res = json({ ok: true });
  res.headers.append('Set-Cookie', await signIn({ email: address, language: oneOf(input, 'language', ['en', 'fr', 'ar']) }));
  return res;
});
