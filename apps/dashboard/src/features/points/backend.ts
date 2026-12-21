// A customer's points for the admin (QA U-13) behind one interface: the API through the generated client
// (`/v1/admin/customers/{id}/points*`), or the in-memory mock with the same shapes (DASHBOARD_API_MOCK=1).
import { apiCall as call, apiClient, apiHeaders as headers } from '@/api/client';
import type { ApiResult } from '@/lib/auth/panel-session';
import { mockBackends } from '@/lib/mock-backends';
import type { Points, PointsAdjustment, PointsPage } from './types';

export interface PointsBackend {
  get(token: string, lang: string, customerId: string): Promise<ApiResult<Points>>;
  /** Newest first, cursor paging. */
  transactions(token: string, lang: string, customerId: string, cursor?: string): Promise<ApiResult<PointsPage>>;
  /** `key` is the attempt's Idempotency-Key: a retry with it moves nothing again. */
  adjust(token: string, lang: string, customerId: string, key: string, body: PointsAdjustment): Promise<ApiResult<Points>>;
}

function apiBackend(): PointsBackend {
  const api = apiClient();
  const path = (id: string) => ({ path: { id } });
  return {
    get: (token, lang, id) => call(api.GET('/v1/admin/customers/{id}/points', { params: path(id), headers: headers(token, lang) })),
    transactions: (token, lang, id, cursor) =>
      call(api.GET('/v1/admin/customers/{id}/points/transactions', { params: { ...path(id), query: { ...(cursor && { cursor }) } }, headers: headers(token, lang) })),
    adjust: (token, lang, id, key, body) =>
      call(api.POST('/v1/admin/customers/{id}/points/adjustments', { params: { ...path(id), header: { 'Idempotency-Key': key } }, body, headers: headers(token, lang) })),
  };
}

export function pointsBackend(): PointsBackend {
  return mockBackends()?.points ?? apiBackend();
}
