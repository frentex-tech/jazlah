// Farm-visit bookings for the admin (#168 part B), read only (visits.md §5.4, §11; the vendor filter reads
// settings-backend.ts's /api/admin/visits/vendors), behind one interface: the API
// through the generated client, or the in-memory mock with the same shapes (DASHBOARD_API_MOCK=1).
import { apiCall as call, apiClient, apiHeaders as headers } from '@/api/client';
import type { ApiResult } from '@/lib/auth/panel-session';
import { mockBackends } from '@/lib/mock-backends';
import type { VisitQuery } from './schema';
import type { AdminVisit, AdminVisitPage } from './types';

export interface VisitsBackend {
  /** Every status, `startsAt` ascending; 404 FEATURE_DISABLED while `visits` is off (§1). */
  list(token: string, lang: string, query: VisitQuery): Promise<ApiResult<AdminVisitPage>>;
  get(token: string, lang: string, id: string): Promise<ApiResult<AdminVisit>>;
}

type Init = { params?: { query?: object; path?: object }; headers: Record<string, string> };
type Reply<T> = Promise<{ data?: T; error?: unknown; response: Response }>;

function apiBackend(): VisitsBackend {
  // TEMP until #166 OpenAPI: the generated client has no /v1/admin/visits paths yet; drop the cast after the regen.
  const api = apiClient() as unknown as { GET: <T>(path: string, init: Init) => Reply<T> };
  return {
    list: (token, lang, query) => call(api.GET<AdminVisitPage>('/v1/admin/visits', { params: { query }, headers: headers(token, lang) })),
    get: (token, lang, id) => call(api.GET<AdminVisit>('/v1/admin/visits/{id}', { params: { path: { id } }, headers: headers(token, lang) })),
  };
}

export function visitsBackend(): VisitsBackend {
  return mockBackends()?.visits ?? apiBackend();
}
