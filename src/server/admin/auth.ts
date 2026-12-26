import 'server-only';
import { SignJWT, jwtVerify } from 'jose';
import { rows, tx, type Db } from '../db';
import { googleIdentity } from '../familyAuth';
import { Refusal, cookie, readCookie } from '../http';
import { hash, newToken, same } from '../secrets';
import { join } from './join';
import { newSecret, seal, stepOf, unseal } from './totp';

// The staff entrance: 1) Google, or an address and its password (password.ts), says who it is, 2) six digits from an authenticator app, asked once every 30 days on a device.
const SESSION = 'as_admin', GOOGLE = 'as_admin_google', HALF = 'as_admin_half', TRUST = 'as_admin_trust';
const IDLE_MINUTES = 30;
const DAY_HOURS = 12;
const TRUST_DAYS = 30;
const TRIES = 5; // then a pause of 15 minutes for that person

export type Role = 'owner' | 'office' | 'teacher';
export interface Staff { id: number; email: string; name: string; role: Role }

/** STAFF_GATE_SECRET: 32 random characters or more, on the staff site only. Changing it means every authenticator is set up again. */
function master() {
  const s = process.env.STAFF_GATE_SECRET ?? '';
  if (s.length < 32) throw new Error('STAFF_GATE_SECRET is not set');
  return s;
}
export const signed = (audience: string, subject: string, life: string, claims: Record<string, unknown> = {}) =>
  new SignJWT(claims).setProtectedHeader({ alg: 'HS256' }).setSubject(subject).setAudience(audience).setIssuedAt().setExpirationTime(life).sign(new TextEncoder().encode(master()));
export async function opened(req: Request, name: string) {
  const pass = readCookie(req, name), key = new TextEncoder().encode(master());
  if (!pass) return null;
  return jwtVerify(pass, key, { audience: name, algorithms: ['HS256'], requiredClaims: ['exp', 'sub'] }).then((v) => v.payload, () => null);
}

export async function audit(db: Db | undefined, staff: number, action: string, detail: Record<string, unknown> = {}) {
  await rows('insert into centre.audit_log (staff_id, action, detail) values ($1, $2, $3)', [staff, action, JSON.stringify(detail)], db);
}

/** Who holds an open session. A person taken off the list is out at once. */
export async function signedInStaff(req: Request): Promise<Staff | null> {
  const token = readCookie(req, SESSION);
  if (!token) return null;
  const [s] = await rows<Staff>(
    `update centre.staff_sessions x set seen_at = now() from centre.staff s
     where x.token_hash = $1 and s.id = x.staff_id and s.active
       and x.seen_at > now() - make_interval(mins => $2) and x.created_at > now() - make_interval(hours => $3)
     returning s.id, s.email, s.name, s.role`, [hash(token), IDLE_MINUTES, DAY_HOURS]);
  return s ?? null;
}

async function openSession(db: Db, staff: number): Promise<string> {
  const token = newToken();
  await rows('delete from centre.staff_sessions where created_at < now() - make_interval(hours => $1)', [DAY_HOURS], db);
  await rows('insert into centre.staff_sessions (token_hash, staff_id) values ($1, $2)', [hash(token), staff], db);
  await rows('update centre.staff set last_sign_in_at = now() where id = $1', [staff], db);
  await audit(db, staff, 'sign-in');
  return cookie(SESSION, token, DAY_HOURS * 3600, 'Strict');
}

// ---- Step 1: Google. It hands a signed identity to our page (no secret needed), which posts it back here. ----
export function toGoogle(req: Request): { url: string; cookie: string } | null {
  const client = process.env.GOOGLE_SIGNIN_CLIENT_ID;
  // the staff site's own addresses, "https://...", with commas; Google returns to the one being visited
  const sites = (process.env.ADMIN_ORIGIN ?? '').split(',').filter(Boolean), site = sites.find((s) => new URL(s).host === req.headers.get('host')) ?? sites[0];
  if (!client || !site) return null;
  const state = newToken(), nonce = newToken();
  const url = `https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({
    client_id: client, redirect_uri: `${site}/api/admin/google/callback/`, response_type: 'id_token', scope: 'openid email', state, nonce, prompt: 'select_account' })}`;
  return { url, cookie: cookie(GOOGLE, `${state}.${nonce}`, 600) };
}

type Known = Staff & { confirmed: boolean; made: string | null };
/** Someone on the staff list who may come in. */
export const known = async (email: string): Promise<Known | undefined> =>
  (await rows<Known>(
    `select s.id, s.email, s.name, s.role, t.confirmed_at is not null as confirmed, extract(epoch from t.confirmed_at)::text as made
     from centre.staff s left join centre.staff_totp t on t.staff_id = s.id where s.email = $1 and s.active`, [email]))[0];

/** Step 1 is done. The cookies to set: a session at once on a device that gave the code in the last 30 days, else the way to step 2. */
export async function pastFirst(req: Request, s: Known): Promise<string[]> {
  const trust = await opened(req, TRUST);
  if (s.confirmed && trust?.sub === s.email && trust.made === s.made) return [await tx((db) => openSession(db, s.id))];
  return [cookie(HALF, await signed(HALF, s.email, '10m'), 600, 'Strict')];
}

export async function fromGoogle(req: Request, token: string, state: string): Promise<string[]> {
  const [wanted, nonce] = (readCookie(req, GOOGLE) ?? '').split('.');
  if (!nonce || !same(wanted, state)) throw new Refusal(400, 'google');
  const { email } = await googleIdentity(token, nonce).catch(() => { throw new Refusal(400, 'google'); });
  let s = await known(email);
  if (!s) { await join(req, email); s = await known(email); }
  if (!s) throw new Refusal(403, 'not_staff');
  return [cookie(GOOGLE, '', 0), ...await pastFirst(req, s)];
}

/** Someone past step 1. `next dev` alone may name a person in ADMIN_DEV_EMAIL instead. */
async function pastGoogle(req: Request) {
  const email = process.env.NODE_ENV === 'development' && process.env.ADMIN_DEV_EMAIL ? process.env.ADMIN_DEV_EMAIL : (await opened(req, HALF))?.sub;
  return email ? known(email) : undefined;
}

// ---- Step 2: the authenticator app ----
export type Entrance =
  | { step: 'in'; name: string; email: string; role: Role }
  | { step: 'google' }
  | { step: 'code'; email: string }
  | { step: 'setup'; email: string; key: string; link: string }; // `link` is the QR code, or opens the app on a phone

export async function entrance(req: Request): Promise<Entrance> {
  const me = await signedInStaff(req);
  if (me) return { step: 'in', name: me.name, email: me.email, role: me.role };
  const s = await pastGoogle(req);
  if (!s) return { step: 'google' };
  if (s.confirmed) return { step: 'code', email: s.email };
  // the same key until it is confirmed, so a page opened twice shows the same picture
  await rows('insert into centre.staff_totp (staff_id, secret) values ($1, $2) on conflict (staff_id) do nothing', [s.id, seal(newSecret(), master())]);
  const [t] = await rows<{ secret: string }>('select secret from centre.staff_totp where staff_id = $1', [s.id]);
  const key = unseal(t.secret, master());
  return { step: 'setup', email: s.email, key, link: `otpauth://totp/${encodeURIComponent(`Avenir Souriant:${s.email}`)}?secret=${key}&issuer=${encodeURIComponent('Avenir Souriant')}` };
}

/** The first right code also confirms the app. The row is locked while a try is judged, so guesses sent together gain nothing. */
export async function checkAuthenticator(req: Request, code: string): Promise<string[]> {
  const s = await pastGoogle(req);
  if (!s) throw new Refusal(401, 'signed_out');
  const out = await tx(async (db) => {
    const [t] = await rows<{ secret: string; last: string; paused: boolean }>(
      `select secret, last_step as last, tries >= $2 and tried_at > now() - interval '15 minutes' as paused from centre.staff_totp where staff_id = $1 for update`, [s.id, TRIES], db);
    if (!t) return 'signed_out';
    if (t.paused) return 'too_many';
    const step = /^\d{6}$/.test(code) ? stepOf(unseal(t.secret, master()), code, Number(t.last)) : null;
    if (step === null) {
      await rows('update centre.staff_totp set tries = case when tries >= $2 then 1 else tries + 1 end, tried_at = now() where staff_id = $1', [s.id, TRIES], db);
      await audit(db, s.id, 'sign-in.refused');
      return 'wrong_code'; // returned, not thrown: the count must be kept
    }
    const [now] = await rows<{ made: string; first: boolean }>(
      `update centre.staff_totp set last_step = $2, tries = 0, confirmed_at = coalesce(confirmed_at, now()) where staff_id = $1
       returning extract(epoch from confirmed_at)::text as made, confirmed_at = now() as first`, [s.id, step], db);
    if (now.first) await audit(db, s.id, 'authenticator.added');
    return { made: now.made, session: await openSession(db, s.id) };
  });
  if (typeof out === 'string') throw new Refusal(out === 'too_many' ? 429 : out === 'signed_out' ? 401 : 400, out);
  return [out.session, cookie(HALF, '', 0, 'Strict'), cookie(TRUST, await signed(TRUST, s.email, `${TRUST_DAYS}d`, { made: out.made }), TRUST_DAYS * 86400)];
}

export async function signOutStaff(req: Request): Promise<string> {
  const token = readCookie(req, SESSION);
  if (token) await rows('delete from centre.staff_sessions where token_hash = $1', [hash(token)]);
  return cookie(SESSION, '', 0, 'Strict');
}
