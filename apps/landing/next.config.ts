import type { NextConfig } from 'next';
import path from 'node:path';

const config: NextConfig = {
  output: 'standalone',
  outputFileTracingRoot: path.resolve(__dirname, '../..'),
  transpilePackages: ['@jazlah/ui', '@jazlah/icons'],
  typescript: { tsconfigPath: './tsconfig.typecheck.json' },
  rewrites: async () => [{source:'/',destination:'/index.html'}],
  devIndicators: false,
  pageExtensions: process.env.NODE_ENV === 'development' || process.env.GALLERY_TEST === '1' ? ['tsx','ts','jsx'] : ['tsx','ts'],
  trailingSlash: true,
  reactStrictMode: true,
  poweredByHeader: false,
  images: { unoptimized: true },
};
export default config;
