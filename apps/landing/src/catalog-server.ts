import { cache } from 'react';
import createClient from 'openapi-fetch';
import type { paths } from '@jazlah/api-client';
import type { Card, CardPage, Category, CmsPage, CmsPageSlug, Product, Vendor } from '@/catalog';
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

export type PublicPageResult =
  | { status: 'ok'; page: CmsPage }
  | { status: 'fallback' };

export const fetchPublicPage = cache(async function fetchPublicPage(slug: CmsPageSlug): Promise<PublicPageResult> {
  const api = serverApi();
  if (!api) return { status: 'fallback' };
  try {
    const res = await api.GET('/v1/public/pages/{slug}', {
      params: { path: { slug } },
    });
    if (res.data) return { status: 'ok', page: res.data };
    return { status: 'fallback' };
  } catch {
    return { status: 'fallback' };
  }
});

export async function fetchInitialCatalog(): Promise<InitialCatalog | undefined> {
  const api = serverApi();
  if (!api) return undefined;
  try {
    const [cats, vends, prods] = await Promise.all([
      api.GET('/v1/public/categories'),
      api.GET('/v1/public/vendors', { params: { query: { limit: 50 } } }),
      api.GET('/v1/public/products', { params: { query: { limit: 24 } } }),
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

export async function fetchAllPublicProducts(): Promise<Card[]> {
  const api = serverApi();
  if (!api) return [];
  const items: Card[] = [];
  let cursor: string | undefined;
  try {
    for (let page = 0; page < 50; page++) {
      const res = await api.GET('/v1/public/products', {
        params: { query: { limit: 100, ...(cursor ? { cursor } : {}) } },
      });
      if (!res.data) break;
      items.push(...res.data.items);
      if (!res.data.nextCursor) break;
      cursor = res.data.nextCursor;
    }
  } catch {
    return items;
  }
  return items;
}

export async function fetchAllPublicVendors(): Promise<Vendor[]> {
  const api = serverApi();
  if (!api) return [];
  const items: Vendor[] = [];
  let cursor: string | undefined;
  try {
    for (let page = 0; page < 50; page++) {
      const res = await api.GET('/v1/public/vendors', {
        params: { query: { limit: 100, ...(cursor ? { cursor } : {}) } },
      });
      if (!res.data) break;
      items.push(...res.data.items);
      if (!res.data.nextCursor) break;
      cursor = res.data.nextCursor;
    }
  } catch {
    return items;
  }
  return items;
}
