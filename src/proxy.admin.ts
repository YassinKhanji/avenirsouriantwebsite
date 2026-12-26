import { NextResponse, type NextRequest } from 'next/server';

/** The staff site only (see next.config.ts): never indexed, framed or kept. The pages hold no data; every API call checks both steps. */
export default function proxy(req: NextRequest) {
  const res = NextResponse.next();
  res.headers.set('X-Robots-Tag', 'noindex, nofollow');
  res.headers.set('X-Frame-Options', 'DENY');
  res.headers.set('Referrer-Policy', 'no-referrer');
  if (req.nextUrl.pathname.startsWith('/_next/static/')) return res;
  res.headers.set('Cache-Control', 'no-store');
  return res;
}
