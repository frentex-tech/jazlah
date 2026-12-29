// The in-process mock of backend.ts (DASHBOARD_API_MOCK=1): loaded only through lib/mock-backends.ts. Seeds follow the
// staff, matrix and audit frames (135:59822, 135:60566, 135:61502). Access tokens: «mock-at-admin» is the owner,
// «…-finance» a finance-only admin; «…-limited» is answered PERMISSION_DENIED, as in the other admin mocks.
import type { ApiResult } from '@/lib/auth/panel-session';
import type { StaffBackend } from './backend';
import { AREAS, type Area, type AuditDetail, type Role, type StaffMember } from './types';
import { MOCK_PLATFORM } from '@/features/admin-vendors/backend.mock';

// A role's snapshot as the API records it (staff-roles.service snapshotOf) and labels it (AUDIT_FIELD_LABELS).
const roleRows = (ar: string, en: string, permissions: readonly Area[]) => [
  { key: 'nameAr', label: 'الاسم بالعربي', value: ar }, { key: 'nameEn', label: 'الاسم بالإنجليزي', value: en }, { key: 'permissions', label: 'الصلاحيات', value: permissions.join(', ') },
];
const uid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
type State = { roles: Role[]; staff: StaffMember[]; audit: AuditDetail[] };

function seed(): State {
  const roles: Role[] = [
    { id: uid(9001), name: { ar: 'المالك', en: 'Owner' }, isOwner: true, permissions: [...AREAS], staffCount: 1 },
    { id: uid(9002), name: { ar: 'مدير عام', en: 'General manager' }, isOwner: false, permissions: AREAS.filter((a) => a !== 'staff' && a !== 'audit'), staffCount: 1 },
    { id: uid(9003), name: { ar: 'مشرف عمليات', en: 'Operations lead' }, isOwner: false, permissions: ['orders', 'complaints', 'delivery', 'kitchens', 'marketing'], staffCount: 0 },
    { id: uid(9004), name: { ar: 'المالية', en: 'Finance' }, isOwner: false, permissions: ['finance', 'audit'], staffCount: 1 },
    { id: uid(9005), name: { ar: 'دعم العملاء', en: 'Customer support' }, isOwner: false, permissions: ['orders', 'customers', 'complaints'], staffCount: 1 },
    { id: uid(9006), name: { ar: 'مشرف توصيل', en: 'Delivery lead' }, isOwner: false, permissions: ['orders', 'delivery'], staffCount: 1 },
  ];
  const role = (i: number) => ({ id: roles[i]!.id, name: roles[i]!.name });
  const ago = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString();
  const staff: StaffMember[] = [
    { id: uid(8001), name: 'عبدالرحمن', phone: '+966 5•• ••• 004', role: role(0), lastSignInAt: ago(0), isActive: true },
    { id: uid(8002), name: 'ليلى الغامدي', phone: '+966 5•• ••• 788', role: role(4), lastSignInAt: ago(1), isActive: true },
    { id: uid(8003), name: 'عبدالله السهلي', phone: '+966 5•• ••• 023', role: role(1), lastSignInAt: ago(3), isActive: true },
    { id: uid(8004), name: 'هند القرني', phone: '+966 5•• ••• 035', role: role(3), lastSignInAt: ago(200), isActive: true },
    { id: uid(8005), name: 'يوسف البلوي', phone: '+966 5•• ••• 410', role: role(5), lastSignInAt: ago(400), isActive: false },
  ];
  const actor = (i: number) => ({ id: staff[i]!.id, name: staff[i]!.name });
  const row = (key: string, label: string, value: string) => ({ key, label, value });
  const audit: AuditDetail[] = [
    { id: uid(7001), number: 'A-9121', actor: actor(1), action: 'refunds.refund.created', entity: { type: 'order', id: uid(1), label: 'الطلب #10479' }, ip: '185.93.12.40', at: ago(2), before: [row('refund', 'المسترد', '0.00 ر.س')], after: [row('refund', 'المسترد', '430.00 ر.س')] },
    { id: uid(7002), number: 'A-9120', actor: actor(2), action: 'staff.role.changed', entity: { type: 'staff_role', id: roles[3]!.id, label: 'دور المالية' }, ip: '185.93.12.18', at: ago(4),
      before: roleRows('المالية', 'Finance', ['finance']), after: roleRows('المالية', 'Finance', ['finance', 'marketing', 'audit']) },
    { id: uid(7003), number: 'A-9119', actor: actor(3), action: 'finance.payout.paid', entity: { type: 'vendor_payout', id: uid(2), label: 'الدفعة #P-0403' }, ip: '94.99.201.7', at: ago(30), before: null, after: null },
    { id: uid(7004), number: 'A-9118', actor: actor(2), action: 'settings.operations.updated', entity: { type: 'operations_settings', id: uid(3), label: 'إعدادات التوصيل' }, ip: '185.93.12.18', at: ago(40), before: [row('fee', 'رسوم التوصيل', '15.00 ر.س')], after: [row('fee', 'رسوم التوصيل', '20.00 ر.س')] },
    { id: uid(7005), number: 'A-9117', actor: actor(1), action: 'settings.features.updated', entity: { type: 'operations_settings', id: uid(3), label: null }, ip: '185.93.12.40', at: ago(50),
      before: [row('wallet', 'wallet', 'false')], after: [row('wallet', 'wallet', 'true')] },
  ];
  return { roles, staff, audit };
}

const g = globalThis as { __staff?: State };
const state = (g.__staff ??= seed());
const PAGE = 10;
const denied = { ok: false, code: 'PERMISSION_DENIED', status: 403 } as const;
const missing = { ok: false, code: 'NOT_FOUND', status: 404 } as const;
const invalid = (field: string, c: string) => ({ ok: false, code: 'VALIDATION_FAILED', status: 400, details: [{ field, constraints: [c] }] }) as const;
const limited = (token: string) => token.endsWith('-limited');
const ok = <T>(data: T): ApiResult<T> => ({ ok: true, data: structuredClone(data) });
const page = <T>(rows: T[], cursor?: string) => {
  const start = cursor ? Number(cursor) : 0;
  return { items: rows.slice(start, start + PAGE), nextCursor: start + PAGE < rows.length ? String(start + PAGE) : null };
};
const recount = () => state.roles.forEach((r) => (r.staffCount = state.staff.filter((s) => s.role.id === r.id && s.isActive).length));
const log = (action: string, entity: AuditDetail['entity'], before: AuditDetail['before'], after: AuditDetail['after']) =>
  state.audit.unshift({ id: crypto.randomUUID(), number: `A-${9122 + state.audit.length}`, actor: { id: state.staff[0]!.id, name: state.staff[0]!.name }, action, entity, ip: '127.0.0.1', at: new Date().toISOString(), before, after });

export const mockStaff: StaffBackend = {
  async me(token) {
    const platformVendorId = MOCK_PLATFORM.id;
    if (token.endsWith('-finance')) return ok({ isOwner: false, permissions: ['finance'] as Area[], platformVendorId });
    if (token.endsWith('-orders')) return ok({ isOwner: false, permissions: ['orders'] as Area[], platformVendorId }); // QA U-21: no vendors area
    if (token.endsWith('-vendors')) return ok({ isOwner: false, permissions: ['vendors'] as Area[], platformVendorId }); // vendors without settings
    return ok({ isOwner: true, permissions: [...AREAS], platformVendorId });
  },
  async list(token, _lang, cursor) {
    return limited(token) ? denied : ok(page(state.staff, cursor));
  },
  async invite(token, _lang, body) {
    if (limited(token)) return denied;
    const role = state.roles.find((r) => r.id === body.roleId);
    if (!role) return invalid('roleId', 'exists');
    const digits = body.phone.replace(/\D/g, '');
    if (state.staff.some((s) => s.phone.endsWith(digits.slice(-3)) && s.name === body.name)) return { ok: false, code: 'STAFF_ALREADY_EXISTS', status: 409 };
    const s: StaffMember = { id: crypto.randomUUID(), name: body.name, phone: `+966 5•• ••• ${digits.slice(-3)}`, role: { id: role.id, name: role.name }, lastSignInAt: null, isActive: true };
    state.staff.push(s);
    recount();
    log('staff.member.added', { type: 'staff_member', id: s.id, label: s.name }, null, [{ key: 'role', label: 'الدور', value: role.name.ar }]);
    return ok(s);
  },
  async update(token, _lang, id, patch) {
    if (limited(token)) return denied;
    const s = state.staff.find((x) => x.id === id);
    if (!s) return missing;
    if (s.id === state.staff[0]!.id && patch.isActive === false) return { ok: false, code: 'STAFF_SELF_CHANGE', status: 409 };
    if (s.role.id === state.roles[0]!.id && (patch.isActive === false || (patch.roleId && patch.roleId !== s.role.id)) && state.staff.filter((x) => x.isActive && x.role.id === s.role.id).length === 1) return { ok: false, code: 'ROLE_LOCKED', status: 409 };
    if (patch.roleId) {
      const role = state.roles.find((r) => r.id === patch.roleId);
      if (!role) return invalid('roleId', 'exists');
      log('staff.member.changed', { type: 'staff_member', id, label: s.name }, [{ key: 'role', label: 'الدور', value: s.role.name.ar }], [{ key: 'role', label: 'الدور', value: role.name.ar }]);
      s.role = { id: role.id, name: role.name };
    }
    if (typeof patch.isActive === 'boolean') s.isActive = patch.isActive;
    recount();
    return ok(s);
  },
  async roles(token) {
    return limited(token) ? denied : ok({ items: state.roles, nextCursor: null });
  },
  async createRole(token, _lang, body) {
    if (limited(token)) return denied;
    const r: Role = { id: crypto.randomUUID(), name: body.name, isOwner: false, permissions: body.permissions, staffCount: 0 };
    state.roles.push(r);
    return ok(r);
  },
  async updateRole(token, _lang, id, patch) {
    if (limited(token)) return denied;
    const r = state.roles.find((x) => x.id === id);
    if (!r) return missing;
    if (r.isOwner) return { ok: false, code: 'ROLE_LOCKED', status: 409 };
    if (patch.permissions) {
      log('staff.role.changed', { type: 'staff_role', id, label: r.name.ar }, roleRows(r.name.ar, r.name.en, r.permissions), roleRows(r.name.ar, r.name.en, patch.permissions));
    }
    Object.assign(r, patch);
    return ok(r);
  },
  async audit(token, _lang, q) {
    if (limited(token)) return denied;
    const text = q.q?.trim();
    const rows = state.audit.filter(
      (e) => (!q.actorId || e.actor?.id === q.actorId) && (!q.action || e.action === q.action) && (!q.from || e.at.slice(0, 10) >= q.from) && (!text || (e.entity.label ?? '').includes(text) || e.number.includes(text)),
    );
    return ok(page(rows.map(({ before: _b, after: _a, ...e }) => e), q.cursor));
  },
  async auditEntry(token, _lang, id) {
    if (limited(token)) return denied;
    const e = state.audit.find((x) => x.id === id);
    return e ? ok(e) : missing;
  },
};
