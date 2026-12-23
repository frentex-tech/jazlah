import type { MetadataRoute } from 'next';
import { fetchAllPublicProducts, fetchAllPublicVendors } from '@/catalog-server';
import { buildSitemapEntries } from '@/seo-builders';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, vendors] = await Promise.all([
    fetchAllPublicProducts(),
    fetchAllPublicVendors(),
  ]);
  return buildSitemapEntries(products, vendors);
}
