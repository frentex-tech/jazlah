// Admin complaints (CAN-DSH-1) behind one interface: the API through the generated client (CAN-API-1
// `/v1/admin/complaints*`), or the in-memory mock with the same shapes (DASHBOARD_API_MOCK=1). Until CAN-API-1 lands the
// routes answer NOT_IMPLEMENTED: the pages show «قريبًا» from that answer.
import { apiCall as call, apiClient, apiHeaders as headers } from '@/api/client';
import type { ApiResult } from '@/lib/auth/panel-session';
import { mockBackends } from '@/lib/mock-backends';
import type { Assignee, Complaint, ComplaintPage, ComplaintQuery, Priority, Reject, Resolve } from './types';

export interface ComplaintsBackend {
  list(token: string, lang: string, query: ComplaintQuery): Promise<ApiResult<ComplaintPage>>;
  get(token: string, lang: string, id: string): Promise<ApiResult<Complaint>>;
  /** Escalating sends `urgent`. */
  setPriority(token: string, lang: string, id: string, priority: Priority): Promise<ApiResult<Complaint>>;
  assign(token: string, lang: string, id: string, staffUserId: string | null): Promise<ApiResult<Complaint>>;
  /** Refunds (card or wallet) and notifies the customer with the reply; COMPLAINT_NOT_OPEN once decided, REFUND_EXCEEDS_PAID. */
  resolve(token: string, lang: string, id: string, body: Resolve): Promise<ApiResult<Complaint>>;
  reject(token: string, lang: string, id: string, body: Reject): Promise<ApiResult<Complaint>>;
  /** Who a complaint can be assigned to: the active admin staff (`GET /v1/admin/staff`, first page). */
  assignees(token: string, lang: string): Promise<ApiResult<Assignee[]>>;
}

function apiBackend(): ComplaintsBackend {
  const api = apiClient();
  const path = (id: string) => ({ path: { id } });
  return {
    list: (token, lang, query) => call(api.GET('/v1/admin/complaints', { params: { query }, headers: headers(token, lang) })),
    get: (token, lang, id) => call(api.GET('/v1/admin/complaints/{id}', { params: path(id), headers: headers(token, lang) })),
    setPriority: (token, lang, id, priority) => call(api.PATCH('/v1/admin/complaints/{id}', { params: path(id), body: { priority }, headers: headers(token, lang) })),
    // The contract types a nullable uuid as an object; the value is the staff user's id or null.
    assign: (token, lang, id, staffUserId) =>
      call(api.POST('/v1/admin/complaints/{id}/assign', { params: path(id), body: { staffUserId: staffUserId as unknown as Record<string, never> | null }, headers: headers(token, lang) })),
    resolve: (token, lang, id, body) => call(api.POST('/v1/admin/complaints/{id}/resolve', { params: path(id), body, headers: headers(token, lang) })),
    reject: (token, lang, id, body) => call(api.POST('/v1/admin/complaints/{id}/reject', { params: path(id), body, headers: headers(token, lang) })),
    assignees: async (token, lang) => {
      const r = await call(api.GET('/v1/admin/staff', { params: { query: { limit: 100 } }, headers: headers(token, lang) }));
      return r.ok ? { ok: true, data: r.data.items.filter((s) => s.isActive).map((s) => ({ id: s.id, name: s.name })) } : r;
    },
  };
}

export function complaintsBackend(): ComplaintsBackend {
  return mockBackends()?.complaints ?? apiBackend();
}
