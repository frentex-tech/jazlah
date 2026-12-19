// Admin push campaigns (NOT-DSH-1) behind one interface: the API (JAZ-API-2 `/v1/admin/campaigns*`), or the in-memory
// mock with the same shapes (DASHBOARD_API_MOCK=1).
import { apiCall as call, apiClient, apiHeaders as headers } from '@/api/client';
import type { ApiResult } from '@/lib/auth/panel-session';
import { mockBackends } from '@/lib/mock-backends';
import type { Campaign, CampaignInput, Page, Segment } from './types';

export interface CampaignsBackend {
  list(token: string, lang: string, query: { cursor?: string; limit?: number }): Promise<ApiResult<Page<Campaign>>>;
  get(token: string, lang: string, id: string): Promise<ApiResult<Campaign>>;
  /** A new draft. */
  create(token: string, lang: string, body: CampaignInput): Promise<ApiResult<Campaign>>;
  /** Drafts only (CAMPAIGN_NOT_EDITABLE); `link: null` removes the link. */
  update(token: string, lang: string, id: string, patch: Partial<CampaignInput>): Promise<ApiResult<Campaign>>;
  /** Drafts only. */
  remove(token: string, lang: string, id: string): Promise<ApiResult<null>>;
  /** Now, or at `scheduledAt` (a quiet-hours time moves to 09:00 Riyadh; a past one is VALIDATION_FAILED `inFuture`). */
  send(token: string, lang: string, id: string, body: { scheduledAt?: string }): Promise<ApiResult<Campaign>>;
  /** Scheduled only (CAMPAIGN_NOT_CANCELLABLE). */
  cancel(token: string, lang: string, id: string): Promise<ApiResult<Campaign>>;
  /** How many customers the segment reaches (marketing consent only). */
  preview(token: string, lang: string, segment: Segment): Promise<ApiResult<{ count: number }>>;
}

function apiBackend(): CampaignsBackend {
  const api = apiClient();
  const path = (id: string) => ({ path: { id } });
  return {
    list: (token, lang, query) => call(api.GET('/v1/admin/campaigns', { params: { query }, headers: headers(token, lang) })),
    get: (token, lang, id) => call(api.GET('/v1/admin/campaigns/{id}', { params: path(id), headers: headers(token, lang) })),
    create: (token, lang, body) => call(api.POST('/v1/admin/campaigns', { body, headers: headers(token, lang) })),
    update: (token, lang, id, body) => call(api.PATCH('/v1/admin/campaigns/{id}', { params: path(id), body, headers: headers(token, lang) })),
    remove: (token, lang, id) => call<null>(api.DELETE('/v1/admin/campaigns/{id}', { params: path(id), headers: headers(token, lang) }), true), // 204
    send: (token, lang, id, body) => call(api.POST('/v1/admin/campaigns/{id}/send', { params: path(id), body, headers: headers(token, lang) })),
    cancel: (token, lang, id) => call(api.POST('/v1/admin/campaigns/{id}/cancel', { params: path(id), headers: headers(token, lang) })),
    preview: (token, lang, segment) => call(api.POST('/v1/admin/campaigns/audience-preview', { body: { segment }, headers: headers(token, lang) })),
  };
}

export function campaignsBackend(): CampaignsBackend {
  return mockBackends()?.campaigns ?? apiBackend();
}
