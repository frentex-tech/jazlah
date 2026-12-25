import type { MetadataRoute } from 'next';
import { LOCALES, PAGES, SITE_URL, url, type PagePath } from '@/site';
import type { Card, Category, Vendor } from '@/catalog';
import { categoryPath, productPath, storePath } from '@/links';

const PRIVATE_PREFIXES = [
  'cart/',
  'checkout/',
  'orders/',
  'track/',
  'account/',
  'notifications/',
  'login/',
  '_gallery/',
] as const;

function alternatesFor(path: PagePath) {
  return {
    languages: {
      ...Object.fromEntries(LOCALES.map((l) => [l, `${SITE_URL}${url(l, path)}`])),
      'x-default': `${SITE_URL}${url('ar', path)}`,
    },
  };
}

export function buildSitemapEntries(products: Card[], vendors: Vendor[] = [], categories: Category[] = []): MetadataRoute.Sitemap {
  const staticEntries: MetadataRoute.Sitemap = PAGES.flatMap((path) =>
    LOCALES.map((lang) => ({
      url: `${SITE_URL}${url(lang, path)}`,
      changeFrequency: path === '' || path === 'products/' ? ('daily' as const) : ('monthly' as const),
      priority: path === '' ? 1 : path === 'products/' ? 0.9 : 0.5,
      alternates: alternatesFor(path),
    })),
  );

  const vendorEntries: MetadataRoute.Sitemap = vendors.flatMap((v) => {
    const path = storePath(v);
    return LOCALES.map((lang) => ({
      url: `${SITE_URL}${url(lang, path)}`,
      changeFrequency: 'daily' as const,
      priority: 0.8,
      alternates: alternatesFor(path),
    }));
  });

  const categoryEntries: MetadataRoute.Sitemap = categories.flatMap((c) => {
    const path = categoryPath(c, categories);
    return LOCALES.map((lang) => ({
      url: `${SITE_URL}${url(lang, path)}`,
      changeFrequency: 'daily' as const,
      priority: 0.8,
      alternates: alternatesFor(path),
    }));
  });

  const productEntries: MetadataRoute.Sitemap = products
    .filter((p) => p.isAvailable)
    .flatMap((p) => {
      const path = productPath(p);
      return LOCALES.map((lang) => ({
        url: `${SITE_URL}${url(lang, path)}`,
        changeFrequency: 'daily' as const,
        priority: 0.8,
        alternates: alternatesFor(path),
      }));
    });

  return [...staticEntries, ...categoryEntries, ...vendorEntries, ...productEntries];
}

export function isIndexingEnabled(env: Record<string, string | undefined> = process.env): boolean {
  if (env.ALLOW_INDEXING === 'false' || env.ALLOW_INDEXING === '0') return false;
  if (env.ALLOW_INDEXING === 'true' || env.ALLOW_INDEXING === '1') return true;
  if (env.APP_ENV && env.APP_ENV !== 'production') return false;
  return env.NODE_ENV === 'production';
}

export function buildRobots(allowIndex: boolean): MetadataRoute.Robots {
  if (!allowIndex) {
    return {
      rules: { userAgent: '*', disallow: '/' },
    };
  }
  const disallow = [
    '/bff/',
    ...LOCALES.flatMap((l) => PRIVATE_PREFIXES.map((p) => `/${l}/${p}`)),
  ];
  return {
    rules: { userAgent: '*', allow: '/', disallow },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
