import { json, Refusal, route } from '@/server/http';
import { choosePassword, confirmPassword, passwordIn } from '@/server/admin/password';
import { digits, email, oneOf } from '@/server/input';

/** { email, password } signs in; with `new: true` and `language` it asks for that password to be set; { email, code } confirms it. */
export const POST = route(async (req, input) => {
  const address = email(input), password = input.password;
  let cookies: string[];
  if (input.code !== undefined) cookies = await confirmPassword(req, address, digits(input, 'code'));
  else {
    if (typeof password !== 'string' || !password || password.length > 200) throw new Refusal(400, 'invalid:password');
    if (input.new === true) return choosePassword(req, address, password, oneOf(input, 'language', ['en', 'fr', 'ar']));
    cookies = await passwordIn(req, address, password);
  }
  const res = json({ ok: true });
  for (const c of cookies) res.headers.append('Set-Cookie', c);
  return res;
});
