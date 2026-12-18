// Staff, roles, permissions and the audit log for the admin (ADM-DSH-1). shortcut: the shapes follow the contract agreed
// with the manager on 2026-12-18 (ADM-API-1, #111) until it is declared in openapi.json; then replace them with
// `Schemas[...]` and keep the names. Plain TS: the unit tests run under plain node.

/** A permission is an area: having it means seeing and changing that area. Owners have every area. */
export const AREAS = [
  'overview', 'orders', 'vendors', 'catalog', 'customers', 'complaints', 'delivery', 'kitchens',
  'finance', 'stories', 'loyalty', 'charity', 'marketing', 'staff', 'audit', 'settings',
] as const;
export type Area = (typeof AREAS)[number];

export type Me = { isOwner: boolean; permissions: Area[] };
type Name = { ar: string; en: string };
export type Role = { id: string; name: Name; isOwner: boolean; permissions: Area[]; staffCount: number };
export type StaffMember = { id: string; name: string; phone: string; role: { id: string; name: Name }; lastSignInAt: string | null; isActive: boolean };
export type StaffPage = { items: StaffMember[]; nextCursor: string | null };
export type Invite = { name: string; phone: string; roleId: string };
export type StaffPatch = { roleId?: string; isActive?: boolean };
export type RoleInput = { name: Name; permissions: Area[] };

export type AuditEntry = { id: string; number: string; actor: { id: string; name: string }; action: string; entity: { type: string; id: string; label: string }; ip: string | null; at: string };
export type AuditPage = { items: AuditEntry[]; nextCursor: string | null };
export type Snapshot = { key: string; label: string; value: string }[];
/** `before`/`after` are null for old entries with no snapshot: «لا توجد تفاصيل». */
export type AuditDetail = AuditEntry & { before: Snapshot | null; after: Snapshot | null };
export type AuditQuery = { actorId?: string; action?: string; from?: string; to?: string; q?: string; cursor?: string };

/** The admin path's area (first segment after /admin), or null for pages every admin may open (the denied page). */
const SEGMENT: Record<string, Area> = {
  '': 'overview', orders: 'orders', vendors: 'vendors', catalog: 'catalog', customers: 'customers', complaints: 'complaints',
  delivery: 'delivery', kitchens: 'kitchens', finance: 'finance', stories: 'stories', loyalty: 'loyalty', charity: 'charity',
  marketing: 'marketing', staff: 'staff', 'audit-log': 'audit', settings: 'settings',
};
export function areaOf(pathname: string): Area | null {
  const m = /^(?:\/en)?\/admin(?:\/([^/]*))?/.exec(pathname);
  return m ? (SEGMENT[m[1] ?? ''] ?? null) : null;
}

/** Whether a page of this path may open; an unknown `me` (unreadable) allows it: the API still refuses what is not allowed. */
export const allowed = (me: Me | null, pathname: string) => {
  const area = areaOf(pathname);
  return !me || me.isOwner || area === null || me.permissions.includes(area);
};

/** Each role's permissions changed on the matrix, by role id. */
export function changedRoles(saved: Role[], draft: Record<string, Area[]>) {
  return saved.filter((r) => !r.isOwner && draft[r.id] && [...draft[r.id]!].sort().join() !== [...r.permissions].sort().join()).map((r) => ({ id: r.id, permissions: draft[r.id]! }));
}

/** The rows of an audit diff whose value changed, by key, to highlight. */
export function changedKeys(before: Snapshot | null, after: Snapshot | null) {
  const a = new Map((after ?? []).map((r) => [r.key, r.value]));
  const b = new Map((before ?? []).map((r) => [r.key, r.value]));
  return new Set([...a.keys(), ...b.keys()].filter((k) => a.get(k) !== b.get(k)));
}
