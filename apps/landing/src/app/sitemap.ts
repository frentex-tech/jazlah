import type { MetadataRoute } from 'next';
import { fetchAllPublicProducts, fetchAllPublicVendors, fetchPublicCategories } from '@/catalog-server';
import { buildSitemapEntries } from '@/seo-builders';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, vendors, categories] = await Promise.all([
    fetchAllPublicProducts(),
    fetchAllPublicVendors(),
    fetchPublicCategories(),
  ]);
  return buildSitemapEntries(products, vendors, categories ?? []);
}
