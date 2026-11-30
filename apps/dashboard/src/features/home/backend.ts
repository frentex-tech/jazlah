// The home screens' overview (docs/frontend/dashboard.md) behind one interface: the API through the generated client
// (`/v1/{admin,vendor}/dashboard/overview`), or the in-memory mock with the same shapes for the mock e2e suite.
import { apiCall as call, apiClient, apiHeaders as headers } from '@/api/client';
import type { ApiResult } from '@/lib/auth/panel-session';
import { mockBackends } from '@/lib/mock-backends';
import type { AdminOverview, Range, VendorOverview } from './types';

export interface HomeBackend {
  admin(token: string, lang: string, range: Range): Promise<ApiResult<AdminOverview>>;
  vendor(token: string, lang: string, range: Range): Promise<ApiResult<VendorOverview>>;
}

function apiBackend(): HomeBackend {
  const api = apiClient();
  return {
    admin: (token, lang, range) => call(api.GET('/v1/admin/dashboard/overview', { params: { query: { range } }, headers: headers(token, lang) })),
    vendor: (token, lang, range) => call(api.GET('/v1/vendor/dashboard/overview', { params: { query: { range } }, headers: headers(token, lang) })),
  };
}

export function homeBackend(): HomeBackend {
  return mockBackends()?.home ?? apiBackend();
}
