import type { MetadataRoute } from 'next';
import { LOCALES, PAGES, SITE_URL, url } from '@/site';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES.flatMap((path) =>
    LOCALES.map((lang) => ({
      url: `${SITE_URL}${url(lang, path)}`,
      changeFrequency: 'monthly' as const,
      priority: path === '' ? 1 : 0.5,
      alternates: {
        languages: { ...Object.fromEntries(LOCALES.map((l) => [l, `${SITE_URL}${url(l, path)}`])), 'x-default': `${SITE_URL}${url('ar', path)}` },
      },
    })),
  );
}
