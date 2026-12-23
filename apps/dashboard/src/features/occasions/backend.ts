// Occasion requests for the admin (#123) behind one interface: the API through the generated client (#121 OCC-API-1,
// `/v1/admin/occasions/*`), or the in-memory mock with the same shapes (DASHBOARD_API_MOCK=1).
import { apiCall as call, apiClient, apiHeaders as headers } from '@/api/client';
import type { ApiResult } from '@/lib/auth/panel-session';
import { mockBackends } from '@/lib/mock-backends';
import type { OccasionQuery } from './schema';
import type { AdminOccasion, OccasionCounts, OccasionPage, OccasionSettings, QuoteBody, RejectBody } from './types';

export interface OccasionsBackend {
  /** Without `status`, needs_quote first, then newest first. */
  list(token: string, lang: string, query: OccasionQuery): Promise<ApiResult<OccasionPage>>;
  /** Per status and `balanceOverdue`, whatever the filters. */
  counts(token: string, lang: string): Promise<ApiResult<OccasionCounts>>;
  get(token: string, lang: string, id: string): Promise<ApiResult<AdminOccasion>>;
  /** From needs_quote or expired (else 409 QUOTE_NOT_ALLOWED); answers the detail. */
  quote(token: string, lang: string, id: string, body: QuoteBody): Promise<ApiResult<AdminOccasion>>;
  /** Before any payment (else 409 OCCASION_ACTION_NOT_ALLOWED); answers the detail. */
  reject(token: string, lang: string, id: string, body: RejectBody): Promise<ApiResult<AdminOccasion>>;
  /** Open whatever the flag (§2). */
  settings(token: string, lang: string): Promise<ApiResult<OccasionSettings>>;
  updateSettings(token: string, lang: string, body: OccasionSettings): Promise<ApiResult<OccasionSettings>>;
}

function apiBackend(): OccasionsBackend {
  const api = apiClient();
  const path = (id: string) => ({ path: { id } });
  return {
    list: (token, lang, query) => call(api.GET('/v1/admin/occasions', { params: { query }, headers: headers(token, lang) })),
    counts: (token, lang) => call(api.GET('/v1/admin/occasions/counts', { headers: headers(token, lang) })),
    get: (token, lang, id) => call(api.GET('/v1/admin/occasions/{id}', { params: path(id), headers: headers(token, lang) })),
    quote: (token, lang, id, body) => call(api.POST('/v1/admin/occasions/{id}/quote', { params: path(id), body, headers: headers(token, lang) })),
    reject: (token, lang, id, body) => call(api.POST('/v1/admin/occasions/{id}/reject', { params: path(id), body, headers: headers(token, lang) })),
    settings: (token, lang) => call(api.GET('/v1/admin/occasions/settings', { headers: headers(token, lang) })),
    updateSettings: (token, lang, body) => call(api.PUT('/v1/admin/occasions/settings', { body, headers: headers(token, lang) })),
  };
}

export function occasionsBackend(): OccasionsBackend {
  return mockBackends()?.occasions ?? apiBackend();
}
