// Staff, roles and the audit log (ADM-DSH-1) behind one interface: the API through the generated client (ADM-API-1,
// `/v1/admin/{me,staff,roles,audit-log}*`), or the in-memory mock with the same shapes (DASHBOARD_API_MOCK=1). Until
// ADM-API-1 lands the routes answer NOT_IMPLEMENTED: the pages show «قريبًا», and `me` has no permissions yet, so every
// menu item shows, as before.
import { apiCall as call, apiClient, apiHeaders as headers } from '@/api/client';
import type { ApiResult } from '@/lib/auth/panel-session';
import { mockBackends } from '@/lib/mock-backends';
import type { AuditDetail, AuditPage, AuditQuery, Invite, Me, Role, RoleInput, RolePage, StaffMember, StaffPage, StaffPatch } from './types';

export interface StaffBackend {
  /** The signed-in admin's permissions (`GET /v1/admin/me`). */
  me(token: string, lang: string): Promise<ApiResult<Me>>;
  list(token: string, lang: string, cursor?: string): Promise<ApiResult<StaffPage>>;
  invite(token: string, lang: string, body: Invite): Promise<ApiResult<StaffMember>>;
  /** Refuses deactivating yourself or the last owner. */
  update(token: string, lang: string, id: string, patch: StaffPatch): Promise<ApiResult<StaffMember>>;
  roles(token: string, lang: string): Promise<ApiResult<RolePage>>;
  createRole(token: string, lang: string, body: RoleInput): Promise<ApiResult<Role>>;
  /** The owner role cannot change. */
  updateRole(token: string, lang: string, id: string, patch: Partial<RoleInput>): Promise<ApiResult<Role>>;
  audit(token: string, lang: string, query: AuditQuery): Promise<ApiResult<AuditPage>>;
  auditEntry(token: string, lang: string, id: string): Promise<ApiResult<AuditDetail>>;
}

function apiBackend(): StaffBackend {
  const api = apiClient();
  const path = (id: string) => ({ path: { id } });
  return {
    me: async (token, lang) => {
      const r = await call(api.GET('/v1/admin/me', { headers: headers(token, lang) }));
      // An API from before ADM-API-1 answers the principal only: no permissions known yet.
      return r.ok ? (Array.isArray(r.data.permissions) ? { ok: true, data: { isOwner: r.data.isOwner, permissions: r.data.permissions, platformVendorId: r.data.platformVendorId ?? null } } : { ok: false, code: 'NOT_IMPLEMENTED', status: 501 }) : r;
    },
    list: (token, lang, cursor) => call(api.GET('/v1/admin/staff', { params: { query: { ...(cursor && { cursor }) } }, headers: headers(token, lang) })),
    invite: (token, lang, body) => call(api.POST('/v1/admin/staff', { body, headers: headers(token, lang) })),
    update: (token, lang, id, body) => call(api.PATCH('/v1/admin/staff/{id}', { params: path(id), body, headers: headers(token, lang) })),
    roles: (token, lang) => call(api.GET('/v1/admin/roles', { params: { query: { limit: 100 } }, headers: headers(token, lang) })),
    createRole: (token, lang, body) => call(api.POST('/v1/admin/roles', { body, headers: headers(token, lang) })),
    updateRole: (token, lang, id, body) => call(api.PATCH('/v1/admin/roles/{id}', { params: path(id), body, headers: headers(token, lang) })),
    audit: (token, lang, query) => call(api.GET('/v1/admin/audit-log', { params: { query }, headers: headers(token, lang) })),
    auditEntry: (token, lang, id) => call(api.GET('/v1/admin/audit-log/{id}', { params: path(id), headers: headers(token, lang) })),
  };
}

export function staffBackend(): StaffBackend {
  return mockBackends()?.staff ?? apiBackend();
}
