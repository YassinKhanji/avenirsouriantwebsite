import { json, route } from '@/server/http';
import { checkCode, signIn } from '@/server/familyAuth';
import { digits, email, oneOf } from '@/server/input';

export const POST = route(async (_req, input) => {
  const address = email(input);
  await checkCode(address, digits(input, 'code'));
  const res = json({ ok: true });
  res.headers.append('Set-Cookie', await signIn({ email: address, language: oneOf(input, 'language', ['en', 'fr', 'ar']) }));
  return res;
});
