import { toGoogle } from '@/server/admin/auth';

export async function GET(req: Request) {
  const to = toGoogle(req);
  const headers = new Headers({ Location: to?.url ?? new URL('/?google=failed', req.url).href, 'Cache-Control': 'no-store' });
  if (to) headers.append('Set-Cookie', to.cookie);
  return new Response(null, { status: 302, headers });
}
