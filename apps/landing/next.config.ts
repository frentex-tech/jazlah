import type { NextConfig } from 'next';

// Fully static: `next build` writes out/, which Caddy serves (deploy/production/landing.Dockerfile).
// trailingSlash makes every page a folder with index.html, so /ar/ and /en/privacy/ resolve on a plain file server.
const config: NextConfig = {
  output: 'export',
  trailingSlash: true,
  reactStrictMode: true,
  poweredByHeader: false,
  images: { unoptimized: true },
};

export default config;
