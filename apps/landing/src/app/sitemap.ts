import type { MetadataRoute } from 'next';
import { fetchAllPublicProducts } from '@/catalog-server';
import { buildSitemapEntries } from '@/seo-builders';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const products = await fetchAllPublicProducts();
  return buildSitemapEntries(products);
}
