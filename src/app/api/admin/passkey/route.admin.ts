import type { AuthenticationResponseJSON, RegistrationResponseJSON } from '@simplewebauthn/server';
import { json, route, Refusal } from '@/server/http';
import { register, registerOptions, signInOptions, signInStaff } from '@/server/admin/auth';
import { oneOf, text } from '@/server/input';

/** Two calls each: first without `response` (get the options), then with what the device answered. */
export const POST = route(async (req, input) => {
  const purpose = oneOf(input, 'purpose', ['register', 'sign-in']);
  const answer = input.response;
  if (answer === undefined) return purpose === 'register' ? registerOptions(req) : signInOptions(req);
  if (!answer || typeof answer !== 'object') throw new Refusal(400, 'invalid');
  const signedIn = purpose === 'register'
    ? await register(req, answer as RegistrationResponseJSON, text(input, 'label', 60, true))
    : await signInStaff(req, answer as AuthenticationResponseJSON);
  const res = json({ ok: true });
  res.headers.append('Set-Cookie', signedIn);
  return res;
});
