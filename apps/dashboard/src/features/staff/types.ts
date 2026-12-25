// Staff, roles, permissions and the audit log for the admin (ADM-DSH-1), as the generated client types them (ADM-API-1,
// the Part 1 contract #516). Type-only imports: the unit tests run under plain node.
import type { Schemas } from '../../api/client.ts';

/** A permission is an area: having it means seeing and changing that area. Owners have every area. */
export const AREAS = [
  'overview', 'orders', 'vendors', 'catalog', 'customers', 'complaints', 'delivery', 'kitchens',
  'finance', 'stories', 'ratings', 'loyalty', 'charity', 'marketing', 'staff', 'audit', 'settings',
] as const satisfies readonly Schemas['AdminArea'][];
export type Area = Schemas['AdminArea'];

export type Me = Pick<Schemas['AdminMeResponseDto'], 'isOwner' | 'permissions' | 'platformVendorId'>;
export type Role = Schemas['RoleResponseDto'];
export type RolePage = Schemas['RolePageResponseDto'];
export type StaffMember = Schemas['StaffResponseDto'];
export type StaffPage = Schemas['StaffPageResponseDto'];
export type Invite = Schemas['CreateStaffDto'];
export type StaffPatch = Schemas['UpdateStaffDto'];
export type RoleInput = Schemas['CreateRoleDto'];

export type AuditEntry = Schemas['AuditLogEntryResponseDto'];
export type AuditPage = Schemas['AuditLogPageResponseDto'];
export type Snapshot = Schemas['AuditChangeResponseDto'][];
/** `before`/`after` are null for old entries with no snapshot: «لا توجد تفاصيل». */
export type AuditDetail = Schemas['AuditLogEntryDetailResponseDto'];
export type AuditQuery = { actorId?: string; action?: string; from?: string; to?: string; q?: string; cursor?: string };

/** The admin path's area (first segment after /admin), or null for pages every admin may open (the denied page). */
const SEGMENT: Record<string, Area> = {
  '': 'overview', orders: 'orders', vendors: 'vendors', catalog: 'catalog', customers: 'customers', complaints: 'complaints',
  delivery: 'delivery', kitchens: 'kitchens', cooking: 'kitchens', finance: 'finance', stories: 'stories', ratings: 'ratings', loyalty: 'loyalty', charity: 'charity',
  marketing: 'marketing', content: 'marketing', staff: 'staff', 'audit-log': 'audit', settings: 'settings',
  adha: 'settings', // the season (adha contract §2); its board is under orders, below
  occasions: 'orders', // the queue, detail, quoting and rejecting are under orders (occasions contract §2)
  // TEMP(#149): the area `feed` (feed.md D-9) isn't in the generated AdminArea yet; at regen this becomes 'feed'.
  feed: 'settings',
};
export function areaOf(pathname: string): Area | null {
  if (/^(?:\/en)?\/admin\/customers\/[^/]+\/points\/?$/.test(pathname)) return 'loyalty'; // a customer's points (QA U-13)
  if (/^(?:\/en)?\/admin\/adha\/board(?:\/|$)/.test(pathname)) return 'orders'; // the Adha board and export (§2)
  if (/^(?:\/en)?\/admin\/delivery\/cod(?:\/|$)/.test(pathname)) return 'finance'; // the API's cash area, so no 403 call (QA7 V-5)
  const m = /^(?:\/en)?\/admin(?:\/([^/]*))?/.exec(pathname);
  return m ? (SEGMENT[m[1] ?? ''] ?? null) : null;
}

/** Whether a page of this path may open; an unknown `me` (unreadable) allows it: the API still refuses what is not allowed. */
export const can = (me: Me | null, area: Area) => !me || me.isOwner || me.permissions.includes(area);
export const allowed = (me: Me | null, pathname: string) => {
  const area = areaOf(pathname);
  return area === null || can(me, area);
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
