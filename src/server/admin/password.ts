import 'server-only';
import { randomBytes, scrypt as run, timingSafeEqual } from 'crypto';
import { after } from 'next/server';
import { promisify } from 'util';
import { getTransporter } from '@/lib/mailer';
import { rows, tx } from '../db';
import { Refusal, fault } from '../http';
import { hash, newCode, same } from '../secrets';
import { known, pastFirst } from './auth';
import { aside, join } from './join';

// The other way through step 1: an address on the staff list and a password. The authenticator app still follows.
// The first password, and a forgotten one, are proved by six digits emailed to that address, so nobody can take a colleague's place.
const TRIES = 5; // wrong passwords, then a pause of 15 minutes
const CODE_MINUTES = 10;
const scrypt = promisify(run) as (p: string, salt: Buffer, len: number, o: { N: number; r: number; p: number; maxmem: number }) => Promise<Buffer>;
const COST = { N: 1 << 15, r: 8, p: 3, maxmem: 64 << 20 };

async function sealPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  return `${salt.toString('base64url')}.${(await scrypt(password.normalize('NFKC'), salt, 32, COST)).toString('base64url')}`;
}
async function matches(password: string, stored: string): Promise<boolean> {
  const [salt, key] = stored.split('.').map((s) => Buffer.from(s, 'base64url'));
  return timingSafeEqual(await scrypt(password.normalize('NFKC'), salt, 32, COST), key);
}
const NOBODY = `${'A'.repeat(22)}.${'A'.repeat(43)}`; // a stranger's try takes as long as a colleague's

/** The same answer for a stranger, someone without a password, and a wrong one. The try is counted before it is judged. */
export async function passwordIn(req: Request, email: string, password: string): Promise<string[]> {
  const s = await known(email);
  const [p] = s ? await rows<{ hash: string | null }>(
    `update centre.staff_passwords set tries = case when tries >= $2 then 1 else tries + 1 end, tried_at = now()
     where staff_id = $1 and (tries < $2 or tried_at < now() - interval '15 minutes') returning hash`, [s.id, TRIES]) : [];
  const right = await matches(password, p?.hash ?? NOBODY);
  if (!s || !p?.hash || !right) throw new Refusal(400, 'wrong_password');
  await rows('update centre.staff_passwords set tries = 0 where staff_id = $1', [s.id]);
  return pastFirst(req, s);
}

const MAIL = {
  en: { subject: 'Your staff password at Avenir Souriant', line: 'To confirm your new password, type this code', end: `It works for ${CODE_MINUTES} minutes. If you did not ask for it, ignore this email: your password stays as it is. Never share the code.` },
  fr: { subject: 'Votre mot de passe du personnel, Avenir Souriant', line: 'Pour confirmer votre nouveau mot de passe, tapez ce code', end: `Il fonctionne pendant ${CODE_MINUTES} minutes. Si vous ne l’avez pas demandé, ignorez ce courriel : votre mot de passe ne change pas. Ne partagez jamais le code.` },
  ar: { subject: 'كلمة مرور الموظفين في المستقبل الباسم', line: 'لتأكيد كلمة المرور الجديدة، اكتب هذا الرمز', end: `يعمل الرمز لمدة ${CODE_MINUTES} دقائق. إن لم تطلبه فتجاهل هذه الرسالة، ولن تتغير كلمة مرورك. لا تشارك الرمز مع أحد.` },
} as const;

/** Keeps the new password aside until the emailed code comes back. The answer never says whether the address is on the list. */
export async function choosePassword(req: Request, email: string, password: string, language: keyof typeof MAIL): Promise<void> {
  if (password.length < 10) throw new Refusal(400, 'short_password');
  const s = (await known(email)) ?? (await aside(req, email)), next = await sealPassword(password), code = newCode();
  if (!s) return;
  const [sent] = await rows(
    `insert into centre.staff_passwords as p (staff_id, next_hash, code_hash, code_at, sent, sent_from) values ($1, $2, $3, now(), 1, now())
     on conflict (staff_id) do update set next_hash = $2, code_hash = $3, code_at = now(), code_tries = 0,
       sent = case when p.sent_from > now() - interval '1 hour' then p.sent + 1 else 1 end, sent_from = case when p.sent_from > now() - interval '1 hour' then p.sent_from else now() end
     where p.sent < 5 or p.sent_from <= now() - interval '1 hour' returning staff_id`, [s.id, next, hash(`staff:${s.id}:${code}`)]);
  if (!sent) return; // five an hour: silent, since only a colleague's address could be told so
  const t = MAIL[language], colon = language === 'fr' ? '\u00a0: ' : ': ';
  after(() => getTransporter().sendMail({ from: `"Avenir Souriant" <${process.env.SMTP_USER}>`, to: email, subject: t.subject, text: `${t.line}${colon}${code}\n\n${t.end}` })
    .catch((e) => console.error('Staff code not sent:', fault(e))));
}

/** The code proves the address: the new password counts from now on, and every open session of that person ends. */
export async function confirmPassword(req: Request, email: string, code: string): Promise<string[]> {
  const s = (await known(email)) ?? (await aside(req, email));
  const ok = s && await tx(async (db) => {
    const [p] = await rows<{ code_hash: string; next_hash: string }>(
      `update centre.staff_passwords set code_tries = code_tries + 1
       where staff_id = $1 and code_hash is not null and code_tries < 5 and code_at > now() - make_interval(mins => $2) returning code_hash, next_hash`, [s.id, CODE_MINUTES], db);
    if (!p || !same(p.code_hash, hash(`staff:${s.id}:${code}`))) return false; // returned, not thrown: the count must be kept
    await rows('update centre.staff_passwords set hash = $2, next_hash = null, code_hash = null, tries = 0 where staff_id = $1', [s.id, p.next_hash], db);
    await rows('delete from centre.staff_sessions where staff_id = $1', [s.id], db);
    await rows("insert into centre.audit_log (staff_id, action, detail) values ($1, 'password.changed', '{}')", [s.id], db);
    return true;
  });
  if (!ok) throw new Refusal(400, 'wrong_code');
  let me = await known(email);
  if (!me) { await join(req, email); me = await known(email); }
  if (!me) throw new Refusal(403, 'not_staff');
  return pastFirst(req, me);
}
