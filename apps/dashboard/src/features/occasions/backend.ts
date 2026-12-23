// Occasion requests for the admin (#123) behind one interface: the API (#121 OCC-API-1, `/v1/admin/occasions/*`), or
// the in-memory mock with the same shapes (DASHBOARD_API_MOCK=1).
import type { ApiResult } from '@/lib/auth/panel-session';
import { mockBackends } from '@/lib/mock-backends';
import type { OccasionQuery, QuoteBody, RejectBody } from './schema';
import type { AdminOccasion, OccasionCounts, OccasionPage, OccasionSettings } from './types';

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

// shortcut: types inferred from the contract JSON until #121 lands; then use Schemas['AdminOccasionResponseDto'] etc. and generate the client.
// The generated client has no occasions paths yet, so every call answers NOT_IMPLEMENTED: the pages show «قريبًا».
const unavailable = async () => ({ ok: false, code: 'NOT_IMPLEMENTED', status: 501 }) as const;
const apiBackend: OccasionsBackend = {
  list: unavailable, counts: unavailable, get: unavailable, quote: unavailable, reject: unavailable, settings: unavailable, updateSettings: unavailable,
};

export function occasionsBackend(): OccasionsBackend {
  return mockBackends()?.occasions ?? apiBackend;
}
