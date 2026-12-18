// Sahm Al-Khair for the admin (#180) behind one interface: the API through the generated client (CHR-API-1
// `/v1/admin/charity/*`), or the in-memory mock with the same shapes (DASHBOARD_API_MOCK=1). Until CHR-API-1 lands the
// routes answer NOT_IMPLEMENTED: the pages show «قريبًا» from that answer.
import { apiCall as call, apiClient, apiHeaders as headers } from '@/api/client';
import type { ApiResult } from '@/lib/auth/panel-session';
import { mockBackends } from '@/lib/mock-backends';
import type { CharitySettings, ContributionPage, NewSacrifice, Report, Sacrifice, SacrificePage, SacrificeStatus } from './types';

export interface CharityBackend {
  /** Newest first; `full` is the queue to execute. */
  list(token: string, lang: string, query: { status?: SacrificeStatus; cursor?: string }): Promise<ApiResult<SacrificePage>>;
  /** One batch: the customer app's read (`GET /v1/public/charity/sacrifices/{id}`), the same shape; there is no admin one. */
  get(token: string, lang: string, id: string): Promise<ApiResult<Sacrifice>>;
  create(token: string, lang: string, body: NewSacrifice): Promise<ApiResult<Sacrifice>>;
  /** Records the proof and notifies every contributor; CHARITY_SACRIFICE_NOT_FULL unless `full`. */
  execute(token: string, lang: string, id: string, proofMediaIds: string[]): Promise<ApiResult<Sacrifice>>;
  contributions(token: string, lang: string, id: string, cursor?: string): Promise<ApiResult<ContributionPage>>;
  report(token: string, lang: string, period: { from: string; to: string }): Promise<ApiResult<Report>>;
  /** The next batch's rules; applies to the next batch, audited. */
  settings(token: string, lang: string): Promise<ApiResult<CharitySettings>>;
  updateSettings(token: string, lang: string, body: CharitySettings): Promise<ApiResult<CharitySettings>>;
}

function apiBackend(): CharityBackend {
  const api = apiClient();
  return {
    list: (token, lang, query) => call(api.GET('/v1/admin/charity/sacrifices', { params: { query }, headers: headers(token, lang) })),
    get: (token, lang, id) => call(api.GET('/v1/public/charity/sacrifices/{id}', { params: { path: { id } }, headers: headers(token, lang) })),
    create: (token, lang, body) => call(api.POST('/v1/admin/charity/sacrifices', { body, headers: headers(token, lang) })),
    execute: (token, lang, id, proofMediaIds) =>
      call(api.POST('/v1/admin/charity/sacrifices/{id}/execute', { params: { path: { id } }, body: { proofMediaIds }, headers: headers(token, lang) })),
    contributions: (token, lang, id, cursor) =>
      call(api.GET('/v1/admin/charity/sacrifices/{id}/contributions', { params: { path: { id }, query: { limit: 50, ...(cursor && { cursor }) } }, headers: headers(token, lang) })),
    report: (token, lang, query) => call(api.GET('/v1/admin/charity/report', { params: { query }, headers: headers(token, lang) })),
    settings: (token, lang) => call(api.GET('/v1/admin/charity/settings', { headers: headers(token, lang) })),
    updateSettings: (token, lang, body) => call(api.PUT('/v1/admin/charity/settings', { body, headers: headers(token, lang) })),
  };
}

export function charityBackend(): CharityBackend {
  return mockBackends()?.charity ?? apiBackend();
}
