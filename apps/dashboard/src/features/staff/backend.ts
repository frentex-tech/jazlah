// Staff, roles and the audit log (ADM-DSH-1) behind one interface: the API (ADM-API-1, #111), or the in-memory mock with
// the same shapes (DASHBOARD_API_MOCK=1).
// shortcut: the routes are agreed but not in openapi.json yet, so the API backend answers NOT_IMPLEMENTED (pages show
// «قريبًا», and `me` is unknown: every menu item shows, as before); wire each to the generated client when #111 lands.
import type { ApiResult } from '@/lib/auth/panel-session';
import { mockBackends } from '@/lib/mock-backends';
import type { AuditDetail, AuditPage, AuditQuery, Invite, Me, Role, RoleInput, StaffMember, StaffPage, StaffPatch } from './types';

export interface StaffBackend {
  /** The signed-in admin's permissions (`GET /v1/admin/me`). */
  me(token: string, lang: string): Promise<ApiResult<Me>>;
  list(token: string, lang: string, cursor?: string): Promise<ApiResult<StaffPage>>;
  invite(token: string, lang: string, body: Invite): Promise<ApiResult<StaffMember>>;
  /** Refuses deactivating yourself or the last owner. */
  update(token: string, lang: string, id: string, patch: StaffPatch): Promise<ApiResult<StaffMember>>;
  roles(token: string, lang: string): Promise<ApiResult<Role[]>>;
  createRole(token: string, lang: string, body: RoleInput): Promise<ApiResult<Role>>;
  /** The owner role cannot change. */
  updateRole(token: string, lang: string, id: string, patch: Partial<RoleInput>): Promise<ApiResult<Role>>;
  audit(token: string, lang: string, query: AuditQuery): Promise<ApiResult<AuditPage>>;
  auditEntry(token: string, lang: string, id: string): Promise<ApiResult<AuditDetail>>;
}

const soon = async () => ({ ok: false, code: 'NOT_IMPLEMENTED', status: 501 }) as const;
const apiBackend = (): StaffBackend => ({ me: soon, list: soon, invite: soon, update: soon, roles: soon, createRole: soon, updateRole: soon, audit: soon, auditEntry: soon });

export function staffBackend(): StaffBackend {
  return mockBackends()?.staff ?? apiBackend();
}
