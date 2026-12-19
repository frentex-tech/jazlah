import type { AdminPermission } from './admin-permission.type';

/** What a signed-in admin may open: an owner opens every area. */
export type AdminAccess = Readonly<{
  isOwner: boolean;
  /** Every area for an owner. */
  permissions: readonly AdminPermission[];
}>;
