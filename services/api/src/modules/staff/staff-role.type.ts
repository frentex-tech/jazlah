import type { AdminPermission } from '@common/auth/admin-permission.type';
import type { LocalizedText } from '@common/i18n/localized-text.type';

/** A staff role as the staff module reads it; an owner role's permissions are every area. */
export type StaffRole = Readonly<{
  id: string;
  name: LocalizedText;
  isOwner: boolean;
  permissions: readonly AdminPermission[];
  createdAt: Date;
}>;
