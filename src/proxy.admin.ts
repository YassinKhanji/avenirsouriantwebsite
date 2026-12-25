import { NextResponse, type NextRequest } from 'next/server';
import { gateEmail } from '@/server/admin/gate';

/** The admin site only (see next.config.ts). Without Cloudflare's pass every address answers as if nothing were here. */
export default async function proxy(req: NextRequest) {
  if (!(await gateEmail(req.headers))) return new NextResponse(null, { status: 404 });
  const res = NextResponse.next();
  res.headers.set('X-Robots-Tag', 'noindex, nofollow');
  res.headers.set('X-Frame-Options', 'DENY');
  res.headers.set('Referrer-Policy', 'no-referrer');
  if (req.nextUrl.pathname.startsWith('/_next/static/')) return res;
  res.headers.set('Cache-Control', 'no-store');
  return res;
}
