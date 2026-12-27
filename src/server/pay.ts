import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { rows } from './db';
import { Refusal } from './http';

/**
 * Families pay what they owe by card, on Stripe's own page (owner 2026-12-27). The centre never sees a card. Hidden until STRIPE_SECRET_KEY is
 * set. A payment is written once, whoever tells us first: the family coming back to its page, or Stripe's message to /api/stripe/.
 */
export const payReady = () => Boolean(process.env.STRIPE_SECRET_KEY);

interface Session { id: string; url?: string; payment_status: string; amount_total: number; currency: string; client_reference_id: string | null; payment_intent: string | null }

async function stripe<T>(path: string, form?: Record<string, string>): Promise<T> {
  const res = await fetch(`https://api.stripe.com/v1/${path}`, {
    method: form ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`, ...(form ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}) },
    body: form && new URLSearchParams(form),
    signal: AbortSignal.timeout(15_000),
    cache: 'no-store',
  });
  // Stripe's words can repeat what was sent: only its short code is logged
  if (!res.ok) throw Object.assign(new Error(`Stripe ${res.status}`), { code: ((await res.json().catch(() => null)) as { error?: { code?: string } } | null)?.error?.code ?? res.status });
  return res.json() as Promise<T>;
}

export async function owedCents(account: string): Promise<number> {
  const [r] = await rows<{ cents: number }>("select coalesce(sum(case kind when 'payment' then -cents else cents end), 0)::int as cents from centre.money_lines where account_id = $1", [account]);
  return r.cents;
}

/** Stripe's page for the whole balance, as the server counts it now: the browser never says how much. */
export async function startPayment(account: { id: string; email: string; language: string }, origin: string): Promise<string> {
  if (!payReady()) throw new Refusal(404, 'not_found');
  const cents = await owedCents(account.id);
  if (cents < 50) throw new Refusal(409, 'nothing_owed'); // Stripe's own least
  const back = `${origin}/family/payments/`;
  const s = await stripe<Session>('checkout/sessions', {
    mode: 'payment',
    client_reference_id: account.id,
    customer_email: account.email,
    locale: account.language === 'fr' ? 'fr-CA' : account.language === 'en' ? 'en' : 'auto', // Stripe has no Arabic
    'line_items[0][quantity]': '1',
    'line_items[0][price_data][currency]': 'cad',
    'line_items[0][price_data][unit_amount]': String(cents),
    'line_items[0][price_data][product_data][name]': account.language === 'fr' ? 'Cours à Avenir Souriant' : 'Courses at Avenir Souriant',
    'payment_intent_data[description]': 'Avenir Souriant',
    success_url: `${back}?paid={CHECKOUT_SESSION_ID}`,
    cancel_url: back,
    expires_at: String(Math.floor(Date.now() / 1000) + 31 * 60), // an old page must not take an old balance
  });
  if (!s.url?.startsWith('https://checkout.stripe.com/')) throw new Error('Stripe gave an unexpected address');
  return s.url;
}

/** Reads the payment at Stripe and writes it if it is paid. True once it is on the family's page. `account`: whose it must be. */
export async function recordPayment(session: string, account?: string): Promise<boolean> {
  if (!/^cs_[A-Za-z0-9_]{10,200}$/.test(session)) throw new Refusal(400, 'invalid');
  const s = await stripe<Session>(`checkout/sessions/${session}`);
  if (!s.client_reference_id || (account && s.client_reference_id !== account)) throw new Refusal(404, 'not_found');
  if (s.payment_status !== 'paid' || s.currency !== 'cad' || !s.payment_intent) return false;
  await rows('select centre.card_paid($1, $2, $3)', [s.client_reference_id, s.amount_total, s.payment_intent]);
  return true;
}

/** Stripe's message, only with its signature on these very bytes, less than five minutes old. */
export function signed(raw: string, header: string | null, secret = process.env.STRIPE_WEBHOOK_SECRET, now = Date.now()): boolean {
  const parts = (header ?? '').split(',').map((p) => p.split('='));
  const t = parts.find(([k]) => k === 't')?.[1] ?? '';
  if (!secret || !/^\d+$/.test(t) || Math.abs(now / 1000 - Number(t)) > 300) return false;
  const want = createHmac('sha256', secret).update(`${t}.${raw}`).digest();
  return parts.some(([k, v]) => k === 'v1' && /^[0-9a-f]{64}$/.test(v ?? '') && timingSafeEqual(want, Buffer.from(v, 'hex')));
}

export async function stripeSaid(event: { type?: string; data?: { object?: { id?: string; payment_intent?: string; amount_refunded?: number } } }): Promise<void> {
  const o = event.data?.object;
  if (event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') await recordPayment(String(o?.id));
  if (event.type === 'charge.refunded' && o?.payment_intent && o.amount_refunded) await rows('select centre.card_refunded($1, $2)', [o.payment_intent, o.amount_refunded]);
}
