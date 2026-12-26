import 'server-only';
import {
  generateAuthenticationOptions, generateRegistrationOptions, verifyAuthenticationResponse, verifyRegistrationResponse,
  type AuthenticationResponseJSON, type RegistrationResponseJSON,
} from '@simplewebauthn/server';
import { rows, tx, type Db } from '../db';
import { Refusal, cookie, readCookie } from '../http';
import { hash, newToken } from '../secrets';
import { gateEmail } from './gate';

const COOKIE = 'as_admin';
const IDLE_MINUTES = 30;
const DAY_HOURS = 12;

export type Role = 'owner' | 'office' | 'teacher';
export interface Staff {
  id: number;
  email: string;
  name: string;
  role: Role;
}

/** ADMIN_ORIGIN is the admin site's own address ("https://..."): passkeys work there and nowhere else. */
function site() {
  const origin = process.env.ADMIN_ORIGIN;
  if (!origin) throw new Error('ADMIN_ORIGIN is not set');
  return { origin, host: new URL(origin).hostname };
}

/** The staff member whose emailed code opened this device: step one only, not signed in yet. */
export async function staffAtGate(req: Request): Promise<Staff & { passkeys: number }> {
  const email = await gateEmail(req);
  if (!email) throw new Refusal(401, 'gate');
  const [s] = await rows<Staff & { passkeys: number }>(
    'select id, email, name, role, (select count(*) from centre.staff_passkeys where staff_id = s.id) as passkeys from centre.staff s where email = $1 and active', [email]);
  if (!s) throw new Refusal(403, 'not_staff');
  return s;
}

/** Both steps passed: the device's pass and a session opened with a passkey, for the same person. */
export async function signedInStaff(req: Request): Promise<Staff | null> {
  const s = await staffAtGate(req);
  const token = readCookie(req, COOKIE);
  if (!token) return null;
  const [ok] = await rows(
    `update centre.staff_sessions set seen_at = now() where token_hash = $1 and staff_id = $2
       and seen_at > now() - make_interval(mins => $3) and created_at > now() - make_interval(hours => $4) returning staff_id`,
    [hash(token), s.id, IDLE_MINUTES, DAY_HOURS]);
  return ok ? { id: s.id, email: s.email, name: s.name, role: s.role } : null;
}

export async function audit(db: Db | undefined, staff: number, action: string, detail: Record<string, unknown> = {}) {
  await rows('insert into centre.audit_log (staff_id, action, detail) values ($1, $2, $3)', [staff, action, JSON.stringify(detail)], db);
}

async function openSession(db: Db, staff: number): Promise<string> {
  const token = newToken();
  await rows('delete from centre.staff_sessions where created_at < now() - make_interval(hours => $1)', [DAY_HOURS], db);
  await rows('insert into centre.staff_sessions (token_hash, staff_id) values ($1, $2)', [hash(token), staff], db);
  return cookie(COOKIE, token, DAY_HOURS * 3600, 'Strict');
}

/** The first passkey needs only the gate; every later one needs a session, so a stolen mailbox cannot add its own. */
async function mayRegister(req: Request, s: Staff & { passkeys: number }) {
  if (s.passkeys > 0 && !(await signedInStaff(req))) throw new Refusal(403, 'passkey_exists');
}

const keepChallenge = (staff: number, purpose: string, challenge: string) =>
  rows(`insert into centre.staff_challenges (staff_id, purpose, challenge, expires_at) values ($1, $2, $3, now() + interval '5 minutes')
        on conflict (staff_id, purpose) do update set challenge = excluded.challenge, expires_at = excluded.expires_at`, [staff, purpose, challenge]);

async function takeChallenge(staff: number, purpose: string): Promise<string> {
  const [c] = await rows<{ challenge: string; live: boolean }>(
    'delete from centre.staff_challenges where staff_id = $1 and purpose = $2 returning challenge, expires_at > now() as live', [staff, purpose]);
  if (!c?.live) throw new Refusal(400, 'try_again');
  return c.challenge;
}

export async function registerOptions(req: Request) {
  const s = await staffAtGate(req);
  await mayRegister(req, s);
  const have = await rows<{ id: string; transports: string[] }>('select id, transports from centre.staff_passkeys where staff_id = $1', [s.id]);
  const options = await generateRegistrationOptions({
    rpName: 'Avenir Souriant admin', rpID: site().host, userName: s.email, userDisplayName: s.name, excludeCredentials: have,
    authenticatorSelection: { residentKey: 'preferred', userVerification: 'required' },
  });
  await keepChallenge(s.id, 'register', options.challenge);
  return options;
}

export async function register(req: Request, response: RegistrationResponseJSON, label: string): Promise<string> {
  const s = await staffAtGate(req);
  await mayRegister(req, s);
  const expectedChallenge = await takeChallenge(s.id, 'register');
  const v = await verifyRegistrationResponse({
    response, expectedChallenge, expectedOrigin: site().origin, expectedRPID: site().host, requireUserVerification: true,
  }).catch(() => null);
  if (!v?.verified) throw new Refusal(400, 'try_again');
  const c = v.registrationInfo.credential;
  return tx(async (db) => {
    await rows('select id from centre.staff where id = $1 for update', [s.id], db);
    const [n] = await rows<{ n: number }>('select count(*) as n from centre.staff_passkeys where staff_id = $1', [s.id], db);
    if (n.n !== s.passkeys) throw new Refusal(409, 'try_again'); // another one was added meanwhile
    await rows('insert into centre.staff_passkeys (id, staff_id, public_key, counter, transports, label) values ($1, $2, $3, $4, $5, $6)',
      [c.id, s.id, Buffer.from(c.publicKey), c.counter, response.response.transports ?? [], label], db);
    await audit(db, s.id, 'passkey.added', { label });
    return openSession(db, s.id);
  });
}

export async function signInOptions(req: Request) {
  const s = await staffAtGate(req);
  const have = await rows<{ id: string; transports: string[] }>('select id, transports from centre.staff_passkeys where staff_id = $1', [s.id]);
  if (!have.length) throw new Refusal(409, 'no_passkey');
  const options = await generateAuthenticationOptions({ rpID: site().host, allowCredentials: have, userVerification: 'required' });
  await keepChallenge(s.id, 'sign-in', options.challenge);
  return options;
}

export async function signInStaff(req: Request, response: AuthenticationResponseJSON): Promise<string> {
  const s = await staffAtGate(req);
  const expectedChallenge = await takeChallenge(s.id, 'sign-in');
  const [key] = await rows<{ id: string; public_key: Buffer; counter: number; transports: string[] }>(
    'select id, public_key, counter, transports from centre.staff_passkeys where id = $1 and staff_id = $2', [String(response?.id), s.id]);
  const v = key && (await verifyAuthenticationResponse({
    response, expectedChallenge, expectedOrigin: site().origin, expectedRPID: site().host, requireUserVerification: true,
    credential: { id: key.id, publicKey: new Uint8Array(key.public_key), counter: key.counter, transports: key.transports },
  }).catch(() => null));
  if (!v?.verified) {
    await audit(undefined, s.id, 'sign-in.refused');
    throw new Refusal(400, 'try_again');
  }
  return tx(async (db) => {
    await rows('update centre.staff_passkeys set counter = $2, last_used_at = now() where id = $1', [key.id, v.authenticationInfo.newCounter], db);
    await audit(db, s.id, 'sign-in');
    return openSession(db, s.id);
  });
}

export async function signOutStaff(req: Request): Promise<string> {
  const token = readCookie(req, COOKIE);
  if (token) await rows('delete from centre.staff_sessions where token_hash = $1', [hash(token)]);
  return cookie(COOKIE, '', 0, 'Strict');
}
