import { ADMIN_PERMISSIONS } from '@common/auth/admin-permissions.constants';
import type { AdminPermission } from '@common/auth/admin-permission.type';
import type { StaffRole } from './staff-role.type';

/** A `staff_roles` row as a StaffRole: the owner allows every area; an area no longer known is dropped. */
export function toStaffRole(
  row: Readonly<{
    id: string;
    nameAr: string;
    nameEn: string;
    isOwner: boolean;
    permissions: readonly string[];
    createdAt: Date;
  }>,
): StaffRole {
  return {
    id: row.id,
    name: { ar: row.nameAr, en: row.nameEn },
    isOwner: row.isOwner,
    permissions: row.isOwner
      ? ADMIN_PERMISSIONS
      : ADMIN_PERMISSIONS.filter((area: AdminPermission) =>
          row.permissions.includes(area),
        ),
    createdAt: row.createdAt,
  };
}
