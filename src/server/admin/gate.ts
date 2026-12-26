import 'server-only';
import { SignJWT, jwtVerify } from 'jose';
import { after } from 'next/server';
import { rows } from '../db';
import { checkCode, sendCode } from '../familyAuth';
import { Refusal, cookie, fault, readCookie } from '../http';

const COOKIE = 'as_gate';
const DAYS = 30;
const audience = 'avenir-staff-gate';

/** STAFF_GATE_SECRET: 32 random characters or more, on the staff site only. Changing it asks every device for a code again. */
function secret() {
  const s = process.env.STAFF_GATE_SECRET ?? '';
  if (s.length < 32) throw new Error('STAFF_GATE_SECRET is not set');
  return new TextEncoder().encode(s);
}

/** Step one: the address whose emailed code this device typed in, or null. It opens nothing alone: a passkey must follow. */
export async function gateEmail(req: Request): Promise<string | null> {
  if (process.env.NODE_ENV === 'development' && process.env.ADMIN_DEV_EMAIL) return process.env.ADMIN_DEV_EMAIL; // `next dev` only
  const pass = readCookie(req, COOKIE);
  if (!pass) return null;
  const key = secret();
  try {
    return (await jwtVerify(pass, key, { audience, algorithms: ['HS256'], requiredClaims: ['exp', 'sub'] })).payload.sub ?? null;
  } catch {
    return null;
  }
}

const isStaff = async (email: string) => (await rows('select 1 from centre.staff where email = $1 and active', [email])).length > 0;

/** Emails a code to a staff member. It runs after the answer, so a stranger cannot tell who works here, by words or by time. */
export function askCode(email: string, language: 'en' | 'fr' | 'ar', req: Request) {
  after(async () => {
    try {
      if (await isStaff(email)) await sendCode(email, language, req);
    } catch (e) {
      console.error('Staff code not sent:', e instanceof Refusal ? e.code : fault(e));
    }
  });
}

/** Checks the code and returns the device's pass. */
export async function openGate(email: string, code: string): Promise<string> {
  await checkCode(email, code);
  if (!(await isStaff(email))) throw new Refusal(400, 'wrong_code');
  const pass = await new SignJWT({}).setProtectedHeader({ alg: 'HS256' }).setSubject(email).setAudience(audience)
    .setIssuedAt().setExpirationTime(`${DAYS}d`).sign(secret());
  return cookie(COOKIE, pass, DAYS * 86400, 'Strict');
}
