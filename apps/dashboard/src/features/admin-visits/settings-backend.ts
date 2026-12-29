// The admin's farm visits settings (#168 part B, visits.md §5.4) behind one interface: the API through the generated
// client, or the in-memory mock with the same shapes (DASHBOARD_API_MOCK=1). All four stay open while `visits` is off (§1).
import { apiCall as call, apiClient, apiHeaders as headers } from '@/api/client';
import type { ApiResult } from '@/lib/auth/panel-session';
import { mockBackends } from '@/lib/mock-backends';
import type { VisitVendorQuery } from './settings-schema';
import type { VendorVisits, VendorVisitsBody, VisitSettings, VisitVendorPage } from './types';

export interface VisitSettingsBackend {
  settings(token: string, lang: string): Promise<ApiResult<VisitSettings>>;
  /** A full replace; each weekday's slots in time order. */
  updateSettings(token: string, lang: string, body: VisitSettings): Promise<ApiResult<VisitSettings>>;
  /** Platform first, then by Arabic name. */
  vendors(token: string, lang: string, query: VisitVendorQuery): Promise<ApiResult<VisitVendorPage>>;
  updateVendor(token: string, lang: string, id: string, body: VendorVisitsBody): Promise<ApiResult<VendorVisits>>;
}

function apiBackend(): VisitSettingsBackend {
  const api = apiClient();
  return {
    settings: (token, lang) => call(api.GET('/v1/admin/visits/settings', { headers: headers(token, lang) })),
    updateSettings: (token, lang, body) => call(api.PUT('/v1/admin/visits/settings', { body, headers: headers(token, lang) })),
    vendors: (token, lang, { visitsEnabled, ...query }) =>
      call(api.GET('/v1/admin/visits/vendors', { params: { query: { ...query, ...(visitsEnabled === undefined ? {} : { visitsEnabled: visitsEnabled ? 'true' : 'false' }) } }, headers: headers(token, lang) })),
    updateVendor: (token, lang, id, body) => call(api.PUT('/v1/admin/vendors/{id}/visits', { params: { path: { id } }, body, headers: headers(token, lang) })),
  };
}

export function visitSettingsBackend(): VisitSettingsBackend {
  return mockBackends()?.visitSettings ?? apiBackend();
}
