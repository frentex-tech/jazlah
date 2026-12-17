import type { NextConfig } from 'next';

// Fully static: `next build` writes out/, which Caddy serves (deploy/production/landing.Dockerfile).
// trailingSlash makes every page a folder with index.html, so /ar/ and /en/privacy/ resolve on a plain file server.
// The product pages read GET /v1/public/* on their own origin: Caddy forwards it to the API in production
// (deploy/production/Caddyfile), and `next dev` does here (API_ORIGIN, the production API by default: read-only).
const dev = process.env.NODE_ENV === 'development';
const config: NextConfig = {
  ...(dev
    ? {
        skipTrailingSlashRedirect: true,
        rewrites: async () => [
          { source: '/v1/public/:path*', destination: `${process.env.API_ORIGIN ?? 'https://api.jazla-sa.com'}/v1/public/:path*` },
        ],
      }
    : { output: 'export' as const }),
  devIndicators: false,
  pageExtensions: dev || process.env.GALLERY_TEST === '1' ? ['tsx','ts','jsx'] : ['tsx','ts'],
  trailingSlash: true,
  reactStrictMode: true,
  poweredByHeader: false,
  images: { unoptimized: true },
};

export default config;
