import type { NextConfig } from "next";

import path from "path";

// One codebase, two sites. The private admin site is its own Vercel project with SITE=admin: it builds only the files named
// *.admin.ts(x) (page.admin.tsx, layout.admin.tsx, route.admin.ts, proxy.admin.ts). The public site never contains them.
const pageExtensions = process.env.SITE === 'admin' ? ['admin.tsx', 'admin.ts'] : ['tsx', 'ts'];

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
  turbopack: {
    root: path.resolve(__dirname),
  },
};

export default nextConfig;
