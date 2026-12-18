// Admin complaints (CAN-DSH-1) behind one interface: the API (CAN-API-1, JAZ-API-1), or the in-memory mock with the
// same shapes (DASHBOARD_API_MOCK=1).
// shortcut: the routes are agreed but not in openapi.json yet, so the API backend answers NOT_IMPLEMENTED (the pages show
// «قريبًا»); wire each to the generated client when the contract PR merges.
import type { ApiResult } from '@/lib/auth/panel-session';
import { mockBackends } from '@/lib/mock-backends';
import type { Assignee, Complaint, ComplaintPage, ComplaintQuery, Priority, Reject, Resolve } from './types';

export interface ComplaintsBackend {
  list(token: string, lang: string, query: ComplaintQuery): Promise<ApiResult<ComplaintPage>>;
  get(token: string, lang: string, id: string): Promise<ApiResult<Complaint>>;
  /** Escalating sends `urgent`. */
  setPriority(token: string, lang: string, id: string, priority: Priority): Promise<ApiResult<Complaint>>;
  assign(token: string, lang: string, id: string, staffUserId: string): Promise<ApiResult<Complaint>>;
  /** Refunds (card or wallet) and notifies the customer with the note; COMPLAINT_NOT_OPEN once decided. */
  resolve(token: string, lang: string, id: string, body: Resolve): Promise<ApiResult<Complaint>>;
  reject(token: string, lang: string, id: string, body: Reject): Promise<ApiResult<Complaint>>;
  /** Who a complaint can be assigned to (the admin staff). */
  assignees(token: string, lang: string): Promise<ApiResult<Assignee[]>>;
}

const soon = async () => ({ ok: false, code: 'NOT_IMPLEMENTED', status: 501 }) as const;
const apiBackend = (): ComplaintsBackend => ({ list: soon, get: soon, setPriority: soon, assign: soon, resolve: soon, reject: soon, assignees: soon });

export function complaintsBackend(): ComplaintsBackend {
  return mockBackends()?.complaints ?? apiBackend();
}
