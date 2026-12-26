import { json, route } from '@/server/http';
import { fromGoogle } from '@/server/admin/auth';
import { text } from '@/server/input';

/** Google puts its answer behind the #, which no server sees or logs: this small page posts it to the route below and moves on. */
const PAGE = `<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Avenir Souriant</title><script>
const a = new URLSearchParams(location.hash.slice(1)); history.replaceState(null, '', location.pathname);
fetch(location.pathname, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: a.get('id_token') || '-', state: a.get('state') || '-' }) })
  .then(async (r) => location.replace(r.ok ? '/' : (await r.json()).error === 'not_staff' ? '/?google=not_staff' : a.get('error') === 'access_denied' ? '/' : '/?google=failed'))
  .catch(() => location.replace('/?google=failed'));
</script></html>`;

export async function GET() {
  return new Response(PAGE, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
}

export const POST = route(async (req, input) => {
  const cookies = await fromGoogle(req, text(input, 'token', 5000), text(input, 'state', 100));
  const res = json({ ok: true });
  for (const c of cookies) res.headers.append('Set-Cookie', c);
  return res;
});
