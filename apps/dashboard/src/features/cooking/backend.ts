// «مهام الطبخ» for the admin (KIT-DSH-1 #128) behind one interface: the API (kitchens contract §5.7,
// `/v1/admin/cooking-jobs*`), or the in-memory mock with the same shapes (DASHBOARD_API_MOCK=1).
import { apiCall as call, apiClient, apiHeaders as headers } from '@/api/client';
import type { ApiResult } from '@/lib/auth/panel-session';
import { mockBackends } from '@/lib/mock-backends';
import type { AdminCookingJob, AdminCookingJobPage, CandidateList, CookingSummary, JobStatus, MeatSentBody, RescheduleBody, RescheduleDayList } from './types';

export type JobQuery = { date?: string; status?: JobStatus; kitchenId?: string; cursor?: string; limit?: number };
export type SummaryQuery = { from?: string; to?: string; date?: string };

export interface CookingBackend {
  /** A Riyadh day's jobs (default today), by `dueAt` then `id`. */
  list(token: string, lang: string, query: JobQuery): Promise<ApiResult<AdminCookingJobPage>>;
  get(token: string, lang: string, id: string): Promise<ApiResult<AdminCookingJob>>;
  /** The day tabs' counts, the KPI groups of `date` and the jobs no kitchen can take. */
  summary(token: string, lang: string, query: SummaryQuery): Promise<ApiResult<CookingSummary>>;
  /** Every active or paused kitchen for the job, available first, then by distance. */
  candidates(token: string, lang: string, id: string): Promise<ApiResult<CandidateList>>;
  /** Assigns or reassigns (§3); KITCHEN_FULL, KITCHEN_PAUSED, KITCHEN_ZONE_NOT_SERVED, KITCHEN_DISH_NOT_COOKED, COOKING_JOB_TRANSITION_NOT_ALLOWED. */
  assign(token: string, lang: string, id: string, body: { kitchenId: string }): Promise<ApiResult<AdminCookingJob>>;
  /** `meat_preparing` → `meat_sent`, with Jazlah's driver (D-3). */
  meatSent(token: string, lang: string, id: string, body: MeatSentBody): Promise<ApiResult<AdminCookingJob>>;
  /** «إعادة جدولة» from `unassigned` to `cooking`, with its order; may answer the job back `unassigned`. DAY_FULL, DAY_NOT_AVAILABLE, COOKING_JOB_TRANSITION_NOT_ALLOWED. */
  reschedule(token: string, lang: string, id: string, body: RescheduleBody): Promise<ApiResult<AdminCookingJob>>;
  /** The days (and an Adha job's slots) the job may move to, unavailable ones with their reason. */
  rescheduleDays(token: string, lang: string, id: string): Promise<ApiResult<RescheduleDayList>>;
}

// shortcut: GET /v1/admin/cooking-jobs/{id}/reschedule-days is approved but not in the openapi yet; call it as
// `call(api.GET('/v1/admin/cooking-jobs/{id}/reschedule-days', …))` once it is, and wire it only after
// RescheduleCookingJobDto has slotId (an Adha day's slot can't be sent before). RescheduleDayList reuses the orders'
// RescheduleDayListResponseDto as a guess until the route's own response is published.
const notYet = async () => ({ ok: false, code: 'NOT_IMPLEMENTED', status: 501 }) as const;

function apiBackend(): CookingBackend {
  const api = apiClient();
  const path = (id: string) => ({ path: { id } });
  return {
    list: (token, lang, query) => call(api.GET('/v1/admin/cooking-jobs', { params: { query }, headers: headers(token, lang) })),
    get: (token, lang, id) => call(api.GET('/v1/admin/cooking-jobs/{id}', { params: path(id), headers: headers(token, lang) })),
    summary: (token, lang, query) => call(api.GET('/v1/admin/cooking-jobs/summary', { params: { query }, headers: headers(token, lang) })),
    candidates: (token, lang, id) => call(api.GET('/v1/admin/cooking-jobs/{id}/candidates', { params: path(id), headers: headers(token, lang) })),
    assign: (token, lang, id, body) => call(api.POST('/v1/admin/cooking-jobs/{id}/assign', { params: path(id), body, headers: headers(token, lang) })),
    meatSent: (token, lang, id, body) => call(api.POST('/v1/admin/cooking-jobs/{id}/meat-sent', { params: path(id), body, headers: headers(token, lang) })),
    rescheduleDays: notYet,
    reschedule: (token, lang, id, body) => call(api.POST('/v1/admin/cooking-jobs/{id}/reschedule', { params: path(id), body, headers: headers(token, lang) })),
  };
}

export function cookingBackend(): CookingBackend {
  return mockBackends()?.cooking ?? apiBackend();
}
