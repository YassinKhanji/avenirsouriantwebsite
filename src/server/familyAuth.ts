import 'server-only';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { getTransporter } from '@/lib/mailer';
import { rows, tx } from './db';
import { Refusal, cookie, readCookie } from './http';
import { hash, newCode, newToken, same } from './secrets';

const COOKIE = 'as_family';
const SESSION_DAYS = 30;
const CODE_MINUTES = 10;
const CODE_TRIES = 5;

export interface Account {
  id: string;
  email: string;
  name: string;
  phone: string;
  language: 'en' | 'fr' | 'ar';
}

const MAIL = {
  en: { subject: 'Your Avenir Souriant code', line: 'Your sign-in code is', end: `It works for ${CODE_MINUTES} minutes. If you did not ask for it, ignore this email and never share the code.` },
  fr: { subject: 'Votre code Avenir Souriant', line: 'Votre code de connexion est', end: `Il fonctionne pendant ${CODE_MINUTES} minutes. Si vous ne l’avez pas demandé, ignorez ce courriel et ne partagez jamais le code.` },
  ar: { subject: 'رمز الدخول إلى المستقبل الباسم', line: 'رمز الدخول الخاص بك هو', end: `يعمل الرمز لمدة ${CODE_MINUTES} دقائق. إن لم تطلبه فتجاهل هذه الرسالة، ولا تشارك الرمز مع أحد.` },
} as const;

/** Emails a six-digit code. The answer is the same whether or not the address is known to the centre. */
export async function sendCode(email: string, language: 'en' | 'fr' | 'ar', req: Request): Promise<void> {
  const ip = hash(`ip:${req.headers.get('cf-connecting-ip') ?? req.headers.get('x-real-ip') ?? ''}`);
  const code = newCode();
  await tx(async (db) => {
    // One at a time, so parallel requests cannot all pass the count.
    await db.query("select pg_advisory_xact_lock(hashtext('centre.email_codes'))");
    await db.query("delete from centre.email_codes where created_at < now() - interval '1 day'");
    const [n] = await rows<{ mail: number; ip: number; all: number }>(
      `select count(*) filter (where email = $1 and created_at > now() - interval '10 minutes') as mail, count(*) filter (where ip_hash = $2) as ip, count(*) as all
       from centre.email_codes where created_at > now() - interval '1 hour'`, [email, ip], db);
    // The last limit protects the mailbox itself, which the registration emails also use.
    if (n.mail >= 5 || n.ip >= 60 || n.all >= 200) throw new Refusal(429, 'too_many');
    await db.query('update centre.email_codes set used = true where email = $1 and not used', [email]);
    await db.query('insert into centre.email_codes (email, ip_hash, code_hash) values ($1, $2, $3)', [email, ip, hash(`${email}:${code}`)]);
  });
  const t = MAIL[language];
  await getTransporter().sendMail({
    from: `"Avenir Souriant" <${process.env.SMTP_USER}>`,
    to: email,
    subject: t.subject,
    text: `${t.line} ${code}\n\n${t.end}`,
    html: `<div dir="${language === 'ar' ? 'rtl' : 'ltr'}" style="font-family:Helvetica,Arial,sans-serif;color:#0b3a31;font-size:16px;line-height:26px;max-width:480px;margin:0 auto;padding:28px"><p style="margin:0 0 8px">${t.line}</p><p dir="ltr" style="margin:0 0 20px;font-size:34px;line-height:42px;font-weight:700;letter-spacing:8px">${code}</p><p style="margin:0;color:#4a5f5a">${t.end}</p></div>`,
  });
}

export async function checkCode(email: string, code: string): Promise<void> {
  // The try is counted before the comparison, in one statement, so parallel guesses cannot share one.
  const [row] = await rows<{ id: number; code_hash: string }>(
    `update centre.email_codes set attempts = attempts + 1
     where id = (select id from centre.email_codes where email = $1 and not used order by id desc limit 1)
       and attempts < $2 and created_at > now() - make_interval(mins => $3)
     returning id, code_hash`, [email, CODE_TRIES, CODE_MINUTES]);
  // None left to compare with: used, too old, or tried too often. Only a new code helps.
  if (!row) throw new Refusal(400, 'code_over');
  if (!same(row.code_hash, hash(`${email}:${code}`))) throw new Refusal(400, 'wrong_code');
  const used = await rows('update centre.email_codes set used = true where id = $1 and not used returning id', [row.id]);
  if (!used.length) throw new Refusal(400, 'code_over');
}

/** Signs in the owner of a proven address, making the account on the first visit. Returns the cookie. */
export async function signIn(who: { email: string; name?: string; language?: string; googleSub?: string }): Promise<string> {
  const token = newToken();
  await tx(async (db) => {
    const [account] = await rows<{ id: string; disabled: boolean }>(
      `insert into centre.accounts as a (email, name, language, google_sub, last_sign_in_at)
       values ($1, $2, coalesce($3, 'fr'), $4, now())
       on conflict (email) do update set last_sign_in_at = now(), google_sub = coalesce(a.google_sub, excluded.google_sub),
         name = case when a.name = '' then excluded.name else a.name end
       returning id, disabled`, [who.email, who.name ?? '', who.language ?? null, who.googleSub ?? null], db);
    if (account.disabled) throw new Refusal(403, 'disabled');
    await db.query('delete from centre.account_sessions where account_id = $1 and seen_at < now() - make_interval(days => $2)', [account.id, SESSION_DAYS]);
    await db.query('insert into centre.account_sessions (token_hash, account_id) values ($1, $2)', [hash(token), account.id]);
  });
  return cookie(COOKIE, token, SESSION_DAYS * 86400);
}

/** The signed-in family, or null. Also for server components: `currentFamily(new Request(url, { headers: await headers() }))`. */
export async function currentFamily(req: Request): Promise<Account | null> {
  const token = readCookie(req, COOKIE);
  if (!token) return null;
  const [a] = await rows<Account & { stale: boolean }>(
    `select a.id, a.email, a.name, a.phone, a.language, s.seen_at < now() - interval '1 day' as stale
     from centre.account_sessions s join centre.accounts a on a.id = s.account_id
     where s.token_hash = $1 and not a.disabled and s.seen_at > now() - make_interval(days => $2)`, [hash(token), SESSION_DAYS]);
  if (!a) return null;
  if (a.stale) await rows('update centre.account_sessions set seen_at = now() where token_hash = $1', [hash(token)]);
  return { id: a.id, email: a.email, name: a.name, phone: a.phone, language: a.language };
}

export async function requireFamily(req: Request): Promise<Account> {
  const a = await currentFamily(req);
  if (!a) throw new Refusal(401, 'signed_out');
  return a;
}

export async function signOut(req: Request): Promise<string> {
  const token = readCookie(req, COOKIE);
  if (token) await rows('delete from centre.account_sessions where token_hash = $1', [hash(token)]);
  return cookie(COOKIE, '', 0);
}

// ---- Google ("Continue with Google"): the authorization code flow with PKCE, state and nonce ----

export const googleReady = () => Boolean(process.env.GOOGLE_SIGNIN_CLIENT_ID && process.env.GOOGLE_SIGNIN_CLIENT_SECRET && process.env.SITE_ORIGIN);
export const googleReturn = () => `${process.env.SITE_ORIGIN}/api/family/google/callback/`;
const googleKeys = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));

export async function googleAccount(code: string, verifier: string, nonce: string): Promise<{ email: string; name: string; googleSub: string }> {
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    body: new URLSearchParams({
      grant_type: 'authorization_code', code, code_verifier: verifier, redirect_uri: googleReturn(),
      client_id: process.env.GOOGLE_SIGNIN_CLIENT_ID!, client_secret: process.env.GOOGLE_SIGNIN_CLIENT_SECRET!,
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Refusal(400, 'google');
  const { id_token } = (await res.json()) as { id_token?: string };
  if (!id_token) throw new Refusal(400, 'google');
  return googleIdentity(id_token, nonce);
}

/** What Google signed for this site and this visit, and nothing else. The staff entrance uses it too. */
export async function googleIdentity(idToken: string, nonce: string): Promise<{ email: string; name: string; googleSub: string }> {
  const { payload } = await jwtVerify(idToken, googleKeys, {
    issuer: ['https://accounts.google.com', 'accounts.google.com'], audience: process.env.GOOGLE_SIGNIN_CLIENT_ID!, algorithms: ['RS256'], requiredClaims: ['exp'],
  });
  if (payload.nonce !== nonce || payload.email_verified !== true || typeof payload.email !== 'string' || !payload.sub) throw new Refusal(400, 'google');
  return { email: payload.email.toLowerCase(), name: typeof payload.name === 'string' ? payload.name.slice(0, 120) : '', googleSub: payload.sub };
}
