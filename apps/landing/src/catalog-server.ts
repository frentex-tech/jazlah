import { cache } from 'react';
import createClient from 'openapi-fetch';
import type { paths } from '@jazlah/api-client';
import type { Card, CardPage, Category, CmsPage, CmsPageSlug, Product, Vendor } from '@/catalog';
import { DEFAULT_CITIES } from '@/cities';
import { canBeSlug, findBySlug, isId } from '@/links';
import type { Locale } from '@/site';
import type { InitialCatalog } from '@/components/catalog/ProductsBrowser';

export const CATALOG_REVALIDATE = 300;

function serverApi() {
  const baseUrl = process.env.API_ORIGIN;
  if (!baseUrl) return null;
  return createClient<paths>({
    baseUrl,
    fetch: (input) => fetch(input, { next: { revalidate: CATALOG_REVALIDATE }, redirect: 'error' }),
  });
}

export type PublicProductResult =
  | { status: 'ok'; product: Product }
  | { status: 'not_found' }
  | { status: 'error' };

export const fetchPublicProduct = cache(async function fetchPublicProduct(id: string): Promise<PublicProductResult> {
  const api = serverApi();
  if (!api) return { status: 'error' };
  try {
    const res = await api.GET('/v1/public/products/{id}', {
      params: { path: { id } },
    });
    if (res.response.status === 404 || res.response.status === 400) {
      return { status: 'not_found' };
    }
    if (res.data) return { status: 'ok', product: res.data };
    return { status: 'error' };
  } catch {
    return { status: 'error' };
  }
});

export type PublicVendorResult =
  | { status: 'ok'; vendor: Vendor }
  | { status: 'not_found' }
  | { status: 'error' };

export const fetchPublicVendor = cache(async function fetchPublicVendor(id: string): Promise<PublicVendorResult> {
  const api = serverApi();
  if (!api) return { status: 'error' };
  try {
    const res = await api.GET('/v1/public/vendors/{id}', {
      params: { path: { id } },
    });
    if (res.response.status === 404 || res.response.status === 400) {
      return { status: 'not_found' };
    }
    if (res.data) return { status: 'ok', vendor: res.data };
    return { status: 'error' };
  } catch {
    return { status: 'error' };
  }
});

export type InitialStoreData =
  | { status: 'not_found' }
  | {
      status: 'ok';
      vendor: Vendor;
      categories: Category[];
      products: CardPage | null;
    }
  | { status: 'error' };

export async function fetchInitialStoreData(id: string): Promise<InitialStoreData> {
  const vendorRes = await fetchPublicVendor(id);
  if (vendorRes.status === 'not_found') return { status: 'not_found' };
  if (vendorRes.status === 'error') return { status: 'error' };

  const api = serverApi();
  if (!api) {
    return { status: 'ok', vendor: vendorRes.vendor, categories: [], products: null };
  }
  try {
    const [cats, prods] = await Promise.all([
      api.GET('/v1/public/categories'),
      api.GET('/v1/public/products', { params: { query: { vendorId: id, limit: 24 } } }),
    ]);
    return {
      status: 'ok',
      vendor: vendorRes.vendor,
      categories: cats.data?.items ?? [],
      products: prods.data ?? null,
    };
  } catch {
    return { status: 'ok', vendor: vendorRes.vendor, categories: [], products: null };
  }
}

export type DashboardText = { markdown: string; updatedAt: string };

/** A page written in the dashboard; null (off, missing, empty or unreachable) keeps the text in the code. */
export async function fetchDashboardText(slug: CmsPageSlug, lang: Locale): Promise<DashboardText | null> {
  const page = await fetchPage(slug);
  const markdown = (lang === 'ar' ? page?.contentAr : page?.contentEn)?.trim();
  return page && markdown ? { markdown, updatedAt: page.updatedAt } : null;
}

const fetchPage = cache(async function fetchPage(slug: CmsPageSlug): Promise<CmsPage | null> {
  try {
    const res = await serverApi()?.GET('/v1/public/pages/{slug}', { params: { path: { slug } } });
    return res?.data ?? null;
  } catch {
    return null;
  }
});

/** The cities an active delivery zone names today. Every page waits for this, so it gives up quickly. */
export const fetchCities = cache(async function fetchCities(): Promise<readonly string[]> {
  try {
    const res = await serverApi()?.GET('/v1/public/coverage/cities', { signal: AbortSignal.timeout(3000) });
    return res?.data?.cities.length ? res.data.cities : DEFAULT_CITIES;
  } catch {
    return DEFAULT_CITIES;
  }
});

/** null when the list could not be read. */
export const fetchPublicCategories = cache(async function fetchPublicCategories(): Promise<Category[] | null> {
  try {
    const res = await serverApi()?.GET('/v1/public/categories');
    return res?.data?.items ?? null;
  } catch {
    return null;
  }
});

export async function fetchInitialCatalog(categoryId?: string): Promise<InitialCatalog | undefined> {
  const api = serverApi();
  if (!api) return undefined;
  try {
    const [cats, vends, prods] = await Promise.all([
      api.GET('/v1/public/categories'),
      api.GET('/v1/public/vendors', { params: { query: { limit: 50 } } }),
      api.GET('/v1/public/products', { params: { query: { limit: 24, ...(categoryId ? { categoryId } : {}) } } }),
    ]);
    return {
      categories: cats.data?.items ?? [],
      vendors: vends.data?.items ?? [],
      page: prods.data ?? null,
    };
  } catch {
    return undefined;
  }
}

/** Every page of a public list. The API refuses more than 50 a page. */
async function readAll<T>(
  read: (query: { limit: number; cursor?: string }) => Promise<{ data?: { items: T[]; nextCursor: string | null } }>,
): Promise<{ items: T[]; whole: boolean }> {
  const items: T[] = [];
  let cursor: string | undefined;
  try {
    for (let page = 0; page < 100; page++) {
      const { data } = await read({ limit: 50, ...(cursor ? { cursor } : {}) });
      if (!data) return { items, whole: false };
      items.push(...data.items);
      if (!data.nextCursor) break;
      cursor = data.nextCursor;
    }
  } catch {
    return { items, whole: false };
  }
  return { items, whole: true };
}

export async function fetchAllPublicProducts(): Promise<Card[]> {
  const api = serverApi();
  return api ? (await readAll<Card>((query) => api.GET('/v1/public/products', { params: { query } }))).items : [];
}

export async function fetchAllPublicVendors(): Promise<Vendor[]> {
  const api = serverApi();
  return api ? (await readAll<Vendor>((query) => api.GET('/v1/public/vendors', { params: { query } }))).items : [];
}

export type Found = { status: 'ok'; id: string } | { status: 'not_found' } | { status: 'error' };

/**
 * The id of the product or store an address names. One added since the list was last read is looked for
 * once more in a newer copy; the header only gives that copy its own place in the cache, twice a minute.
 */
export const findId = cache(async function findId(kind: 'products' | 'vendors', value: string): Promise<Found> {
  if (isId(value)) return { status: 'ok', id: value };
  if (!canBeSlug(value)) return { status: 'not_found' };
  const api = serverApi();
  if (!api) return { status: 'error' };
  for (const headers of [{}, { 'x-catalog-copy': String(Math.floor(Date.now() / 30_000)) }]) {
    const { items, whole } = await (kind === 'products'
      ? readAll<Card>((query) => api.GET('/v1/public/products', { params: { query }, headers }))
      : readAll<Vendor>((query) => api.GET('/v1/public/vendors', { params: { query }, headers })));
    const found = findBySlug<{ id: string; name: Vendor['name'] }>(items, value);
    if (found) return { status: 'ok', id: found.id };
    if (!whole) return { status: 'error' };
  }
  return { status: 'not_found' };
});
