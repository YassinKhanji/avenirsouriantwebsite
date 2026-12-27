import { fault, json, Refusal } from '@/server/http';
import { signed, stripeSaid } from '@/server/pay';

/** Stripe's messages: a payment made by someone who closed the page, and a refund. Not signed by Stripe: refused. */
export async function POST(req: Request): Promise<Response> {
  const raw = await req.text();
  if (raw.length > 500_000 || !signed(raw, req.headers.get('stripe-signature'))) return json({ error: 'invalid' }, 400);
  try {
    await stripeSaid(JSON.parse(raw));
    return json({ ok: true });
  } catch (e) {
    if (e instanceof Refusal) return json({ ok: true }); // not one of ours: Stripe need not send it again
    console.error('Request failed:', '/api/stripe/', fault(e));
    return json({ error: 'unavailable' }, 500); // Stripe tries again for days
  }
}
