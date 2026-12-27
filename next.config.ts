import type { NextConfig } from "next";

import path from "path";

// One codebase, two sites. The private admin site is its own Vercel project with SITE=admin: it builds only the files named
// *.admin.ts(x) (page.admin.tsx, layout.admin.tsx, route.admin.ts, proxy.admin.ts). The public site never contains them.
const pageExtensions = process.env.SITE === 'admin' ? ['admin.tsx', 'admin.ts'] : ['tsx', 'ts'];

// What a page may load and where it may send: a script slipped into a page can reach no other server, by request or by form. The one frame is
// the map of the contact page; signing in with Google and paying on Stripe's page are ordinary links away. A new outside service must be added here.
// shortcut: inline scripts stay allowed (Next writes them, most pages are prerendered); nonces need every page rendered per request.
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://static.cloudflareinsights.com", // Cloudflare adds its visitor counter to our pages on the way
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "media-src 'self' blob:",
  "connect-src 'self' https://cloudflareinsights.com",
  "frame-src https://www.google.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

const nextConfig: NextConfig = {
  pageExtensions,
  trailingSlash: true,
  experimental: { viewTransition: true },
  images: {
    unoptimized: true,
  },
  // Registering is done in the family's own account only. Old links and bookmarks still arrive.
  async redirects() {
    return [{ source: '/register-now/', destination: '/family/register/', permanent: false }];
  },
  // The Arabic class landing page is one plain HTML file, without the site's header or popup.
  async rewrites() {
    return [{ source: '/learn-arabic/', destination: '/learn-arabic/index.html' }];
  },
  async headers() {
    return [{
      source: '/:path*',
      headers: [
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
      ],
    }, // pages only: this would replace the stricter rules the printed forms write themselves (/api/admin/paper/); next dev needs eval
    ...(process.env.NODE_ENV === 'production' ? [{ source: '/((?!api/).*)', headers: [{ key: 'Content-Security-Policy', value: CSP }] }] : [])];
  },
  turbopack: {
    root: path.resolve(__dirname),
  },
};

export default nextConfig;
