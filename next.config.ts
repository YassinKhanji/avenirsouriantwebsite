import type { NextConfig } from "next";

import path from "path";

const nextConfig: NextConfig = {
  trailingSlash: true,
  experimental: { viewTransition: true },
  images: {
    unoptimized: true,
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
