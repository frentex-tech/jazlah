// Loyalty for the admin (#174) behind one interface: the API through the generated client (LOY-API-1
// `/v1/admin/loyalty/*`), or the in-memory mock (DASHBOARD_API_MOCK=1). Until LOY-API-1 lands: NOT_IMPLEMENTED («قريبًا»).
import { apiCall as call, apiClient, apiHeaders as headers } from '@/api/client';
import type { ApiResult } from '@/lib/auth/panel-session';
import { mockBackends } from '@/lib/mock-backends';
import type { LoyaltySettings, LoyaltySummary, LoyaltyTiers } from './types';

export interface LoyaltyBackend {
  settings(token: string, lang: string): Promise<ApiResult<LoyaltySettings>>;
  /** Applies from now on; audited. */
  updateSettings(token: string, lang: string, body: LoyaltySettings): Promise<ApiResult<LoyaltySettings>>;
  summary(token: string, lang: string): Promise<ApiResult<LoyaltySummary>>;
  /** The gold and platinum thresholds (points of the last 365 days). */
  tiers(token: string, lang: string): Promise<ApiResult<LoyaltyTiers>>;
  updateTiers(token: string, lang: string, body: LoyaltyTiers): Promise<ApiResult<LoyaltyTiers>>;
}

function apiBackend(): LoyaltyBackend {
  const api = apiClient();
  return {
    settings: (token, lang) => call(api.GET('/v1/admin/loyalty/settings', { headers: headers(token, lang) })),
    updateSettings: (token, lang, body) => call(api.PUT('/v1/admin/loyalty/settings', { body, headers: headers(token, lang) })),
    summary: (token, lang) => call(api.GET('/v1/admin/loyalty/summary', { headers: headers(token, lang) })),
    tiers: (token, lang) => call(api.GET('/v1/admin/loyalty/tiers', { headers: headers(token, lang) })),
    updateTiers: (token, lang, body) => call(api.PUT('/v1/admin/loyalty/tiers', { body, headers: headers(token, lang) })),
  };
}

export function loyaltyBackend(): LoyaltyBackend {
  return mockBackends()?.loyalty ?? apiBackend();
}
