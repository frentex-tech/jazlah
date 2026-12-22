import { cache } from 'react';
import createClient from 'openapi-fetch';
import type { paths } from '@jazlah/api-client';
import type { Card, Product } from '@/catalog';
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
