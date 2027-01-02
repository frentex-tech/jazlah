import { validFeedQuery } from '@/features/feed/filters';
import { isIP } from 'node:net';
import createClient from 'openapi-fetch';
import type { paths } from '@jazlah/api-client';
import type { NextRequest } from 'next/server';
import { findId } from '@/catalog-server';

const noStore = { 'Cache-Control': 'no-store' };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const CURSOR = /^[A-Za-z0-9+/=_-]{1,512}$/;
const CHARITY_STATUSES = ['open', 'full', 'executed'] as const;
type CharityStatus = (typeof CHARITY_STATUSES)[number];
const ORDER_TYPES = ['ready_meat', 'cooked', 'adha'] as const;
type OrderType = (typeof ORDER_TYPES)[number];
const INVALID = Symbol('invalid');

function parseCursor(params: URLSearchParams): string | undefined | typeof INVALID {
  if (!params.has('cursor')) return undefined;
  const raw = params.get('cursor') ?? '';
  return CURSOR.test(raw) ? raw : INVALID;
}

function parseLimit(params: URLSearchParams, max = 50): number | undefined | typeof INVALID {
  if (!params.has('limit')) return undefined;
  const raw = params.get('limit') ?? '';
  if (!/^\d+$/.test(raw)) return INVALID;
  const n = Number(raw);
  return Number.isSafeInteger(n) && n >= 1 && n <= max ? n : INVALID;
}

function parseCharityStatus(params: URLSearchParams): CharityStatus | undefined | typeof INVALID {
  if (!params.has('status')) return undefined;
  const raw = params.get('status') ?? '';
  return (CHARITY_STATUSES as readonly string[]).includes(raw) ? (raw as CharityStatus) : INVALID;
}

function parseOrderType(params: URLSearchParams): OrderType | undefined | typeof INVALID {
  if (!params.has('orderType')) return undefined;
  const raw = params.get('orderType') ?? '';
  return (ORDER_TYPES as readonly string[]).includes(raw) ? (raw as OrderType) : INVALID;
}

function parseUuidParam(params: URLSearchParams, key: string): string | undefined | typeof INVALID {
  if (!params.has(key)) return undefined;
  const raw = params.get(key) ?? '';
  return UUID.test(raw) ? raw : INVALID;
}

function parseIsoDateParam(params: URLSearchParams, key: string): string | undefined | typeof INVALID {
  if (!params.has(key)) return undefined;
  const raw = params.get(key) ?? '';
  return ISO_DATE.test(raw) ? raw : INVALID;
}

function failure(status: number, code: string, retry?: string | null) {
  return Response.json({ code }, {
    status,
    headers: retry ? { ...noStore, 'Retry-After': retry } : noStore,
  });
}

export async function GET(request: NextRequest, context: { params: Promise<{ parts: string[] }> }) {
  const { parts } = await context.params;
  const [resource, , sub] = parts;
  let id = parts[1];
  const query = request.nextUrl.searchParams;
  const ip = request.headers.get('x-jazla-ip') ?? '';
  if (resource === 'feed') {
    if (parts.length < 2 || parts.length > 3 || !validFeedQuery(id, sub, query)) return failure(400, 'VALIDATION_FAILED');
    try {
      const upstream = new URL('/v1/public/' + parts.join('/'), process.env.API_ORIGIN);
      upstream.search = query.toString();
      const response = await fetch(upstream, {
        cache: 'no-store', redirect: 'error',
        headers: isIP(ip) ? { 'X-Forwarded-For': ip } : {},
      });
      const data = await response.json();
      if (!response.ok) {
        if (response.status === 404 && typeof data.details?.reason === 'string')
          return Response.json({ code: data.code, details: { reason: data.details.reason } }, { status: 404, headers: noStore });
        return failure(response.status, data.code, response.headers.get('Retry-After'));
      }
      return Response.json(data, { headers: noStore });
    } catch {
      return failure(502, 'UPSTREAM_UNAVAILABLE');
    }
  }
  const api = createClient<paths>({
    baseUrl: process.env.API_ORIGIN,
    headers: isIP(ip) ? { 'X-Forwarded-For': ip } : {},
    fetch: (input) => fetch(input, { next: { revalidate: 30 }, redirect: 'error' }),
  });

  try {
    // A page that could not look its address up on the server asks here by the same readable name.
    if ((resource === 'products' || resource === 'vendors') && id && !UUID.test(id)) {
      const found = await findId(resource, id);
      if (found.status === 'not_found') return failure(404, 'NOT_FOUND');
      if (found.status === 'error') return failure(502, 'UPSTREAM_UNAVAILABLE');
      id = found.id;
    }
    let result;
    if (parts.length === 1 && resource === 'categories') {
      result = await api.GET('/v1/public/categories');
    } else if (parts.length === 1 && resource === 'vendors') {
      result = await api.GET('/v1/public/vendors', {
        params: { query: {
          q: query.get('q') ?? undefined,
          cursor: query.get('cursor') ?? undefined,
          limit: query.has('limit') ? Number(query.get('limit')) : undefined,
        } },
      });
    } else if (parts.length === 2 && resource === 'vendors') {
      if (!UUID.test(id)) return failure(400, 'VALIDATION_FAILED');
      result = await api.GET('/v1/public/vendors/{id}', { params: { path: { id } } });
    } else if (parts.length === 3 && resource === 'vendors' && sub === 'reviews') {
      const cursor = parseCursor(query);
      const limit = parseLimit(query, 50);
      if (!UUID.test(id) || cursor === INVALID || limit === INVALID) return failure(400, 'VALIDATION_FAILED');
      result = await api.GET('/v1/public/vendors/{id}/reviews', {
        params: { path: { id }, query: { cursor, limit } },
      });
    } else if (parts.length === 1 && resource === 'visit-vendors') {
      const cursor = parseCursor(query);
      const limit = parseLimit(query, 50);
      if (cursor === INVALID || limit === INVALID) return failure(400, 'VALIDATION_FAILED');
      result = await api.GET('/v1/public/visit-vendors', {
        params: { query: { cursor, limit } },
      });
    } else if (parts.length === 3 && resource === 'vendors' && sub === 'visit-slots') {
      const from = parseIsoDateParam(query, 'from');
      const to = parseIsoDateParam(query, 'to');
      if (!UUID.test(id) || from === INVALID || to === INVALID) return failure(400, 'VALIDATION_FAILED');
      const freshApi = createClient<paths>({
        baseUrl: process.env.API_ORIGIN,
        headers: isIP(ip) ? { 'X-Forwarded-For': ip } : {},
        fetch: (input) => fetch(input, { cache: 'no-store', redirect: 'error' }),
      });
      result = await freshApi.GET('/v1/public/vendors/{id}/visit-slots', {
        params: { path: { id }, query: { from, to } },
      });
    } else if (parts.length === 1 && resource === 'stories') {
      result = await api.GET('/v1/public/stories/groups');
    } else if (parts.length === 2 && resource === 'stories' && id === 'feed') {
      const cursor = parseCursor(query);
      const limit = parseLimit(query, 50);
      if (cursor === INVALID || limit === INVALID) return failure(400, 'VALIDATION_FAILED');
      result = await api.GET('/v1/public/stories', {
        params: { query: { cursor, limit } },
      });
    } else if (parts.length === 2 && resource === 'stories' && id === 'settings') {
      result = await api.GET('/v1/public/stories/settings');
    } else if (parts.length === 1 && resource === 'banners') {
      result = await api.GET('/v1/public/cms/banners');
    } else if (parts.length === 1 && resource === 'popups') {
      result = await api.GET('/v1/public/cms/popups');
    } else if (parts.length === 1 && resource === 'settings') {
      result = await api.GET('/v1/public/settings/client');
    } else if (parts.length === 2 && resource === 'charity' && id === 'stats') {
      result = await api.GET('/v1/public/charity/stats');
    } else if (parts.length === 2 && resource === 'charity' && id === 'sacrifices') {
      const cursor = parseCursor(query);
      const limit = parseLimit(query, 50);
      const status = parseCharityStatus(query);
      if (cursor === INVALID || limit === INVALID || status === INVALID) return failure(400, 'VALIDATION_FAILED');
      result = await api.GET('/v1/public/charity/sacrifices', {
        params: { query: { cursor, limit, status } },
      });
    } else if (parts.length === 3 && resource === 'charity' && id === 'sacrifices') {
      if (!UUID.test(sub)) return failure(400, 'VALIDATION_FAILED');
      result = await api.GET('/v1/public/charity/sacrifices/{id}', { params: { path: { id: sub } } });
    } else if (parts.length === 1 && resource === 'dishes') {
      result = await api.GET('/v1/public/dishes');
    } else if (parts.length === 1 && resource === 'adha-season') {
      result = await api.GET('/v1/public/adha-season');
    } else if (parts.length === 2 && resource === 'adha-season' && id === 'days') {
      const vendorId = parseUuidParam(query, 'vendorId');
      const productId = parseUuidParam(query, 'productId');
      if (!vendorId || vendorId === INVALID || productId === INVALID) {
        return failure(400, 'VALIDATION_FAILED');
      }
      result = await api.GET('/v1/public/adha-season/days', {
        params: { query: { vendorId, productId } },
      });
    } else if (parts.length === 2 && resource === 'occasions' && id === 'types') {
      result = await api.GET('/v1/public/occasions/types');
    } else if (parts.length === 1 && resource === 'products') {
      const orderType = parseOrderType(query);
      const dishId = parseUuidParam(query, 'dishId');
      if (orderType === INVALID || dishId === INVALID) return failure(400, 'VALIDATION_FAILED');
      result = await api.GET('/v1/public/products', {
        params: { query: {
          q: query.get('q') ?? undefined,
          categoryId: query.get('categoryId') ?? undefined,
          vendorId: query.get('vendorId') ?? undefined,
          orderType,
          dishId,
          cursor: query.get('cursor') ?? undefined,
          limit: query.has('limit') ? Number(query.get('limit')) : undefined,
        } },
      });
    } else if (parts.length === 2 && resource === 'products' && /^[a-zA-Z0-9_-]+$/.test(id)) {
      result = await api.GET('/v1/public/products/{id}', { params: { path: { id } } });
    } else if (parts.length === 3 && resource === 'products' && sub === 'reviews') {
      const cursor = parseCursor(query);
      const limit = parseLimit(query, 50);
      if (!UUID.test(id) || cursor === INVALID || limit === INVALID) return failure(400, 'VALIDATION_FAILED');
      result = await api.GET('/v1/public/products/{id}/reviews', {
        params: { path: { id }, query: { cursor, limit } },
      });
    } else {
      return failure(404, 'NOT_FOUND');
    }

    const { response, data, error } = result;
    if (!response.ok) {
      return failure(response.status, error?.code ?? 'CATALOG_ERROR', response.headers.get('Retry-After'));
    }
    return Response.json(data, { headers: noStore });
  } catch {
    return failure(502, 'UPSTREAM_UNAVAILABLE');
  }
}
