// Admin push campaigns (NOT-DSH-1) behind one interface: the API (JAZ-API-2 `/v1/admin/campaigns*`), or the in-memory
// mock with the same shapes (DASHBOARD_API_MOCK=1).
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

// shortcut: answers NOT_IMPLEMENTED («قريبًا») until JAZ-API-2's contract merges and the client is regenerated; then
// call the generated client here like the other features.
const soon = async () => ({ ok: false, code: 'NOT_IMPLEMENTED', status: 501 }) as const;
const apiBackend = (): CampaignsBackend => ({ list: soon, get: soon, create: soon, update: soon, remove: soon, send: soon, cancel: soon, preview: soon });

export function campaignsBackend(): CampaignsBackend {
  return mockBackends()?.campaigns ?? apiBackend();
}
