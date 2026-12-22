import { isIP } from 'node:net';
import createClient from 'openapi-fetch';
import type { paths } from '@jazlah/api-client';
import type { NextRequest } from 'next/server';

const noStore = { 'Cache-Control': 'no-store' };

function failure(status: number, code: string, retry?: string | null) {
  return Response.json({ code }, {
    status,
    headers: retry ? { ...noStore, 'Retry-After': retry } : noStore,
  });
}

export async function GET(request: NextRequest, context: { params: Promise<{ parts: string[] }> }) {
  const { parts } = await context.params;
  const [resource, id] = parts;
  const ip = request.headers.get('x-jazla-ip') ?? '';
  const api = createClient<paths>({
    baseUrl: process.env.API_ORIGIN,
    headers: isIP(ip) ? { 'X-Forwarded-For': ip } : {},
    fetch: (input) => fetch(input, { next: { revalidate: 30 }, redirect: 'error' }),
  });

  try {
    let result;
    if (parts.length === 1 && resource === 'categories') {
      result = await api.GET('/v1/public/categories');
    } else if (parts.length === 1 && resource === 'vendors') {
      const query = request.nextUrl.searchParams;
      result = await api.GET('/v1/public/vendors', {
        params: { query: {
          q: query.get('q') ?? undefined,
          cursor: query.get('cursor') ?? undefined,
          limit: query.has('limit') ? Number(query.get('limit')) : undefined,
        } },
      });
    } else if (parts.length === 1 && resource === 'stories') {
      result = await api.GET('/v1/public/stories/groups');
    } else if (parts.length === 1 && resource === 'banners') {
      result = await api.GET('/v1/public/cms/banners');
    } else if (parts.length === 1 && resource === 'settings') {
      result = await api.GET('/v1/public/settings/client');
    } else if (parts.length === 1 && resource === 'products') {
      const query = request.nextUrl.searchParams;
      result = await api.GET('/v1/public/products', {
        params: { query: {
          q: query.get('q') ?? undefined,
          categoryId: query.get('categoryId') ?? undefined,
          vendorId: query.get('vendorId') ?? undefined,
          cursor: query.get('cursor') ?? undefined,
          limit: query.has('limit') ? Number(query.get('limit')) : undefined,
        } },
      });
    } else if (parts.length === 2 && resource === 'products' && /^[a-zA-Z0-9_-]+$/.test(id)) {
      result = await api.GET('/v1/public/products/{id}', { params: { path: { id } } });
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
