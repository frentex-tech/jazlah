import type { AdminAccess } from '@common/auth/admin-access.type';
import type { AdminPermission } from '@common/auth/admin-permission.type';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';

/**
 * Refuses giving out more than you hold (PERMISSION_NOT_HELD): a role's areas, or a role
 * given to staff. An owner gives anything; anyone else only areas they hold, and never
 * the owner role. Pass TARGET_ABOVE_YOU when checking the person or role being changed
 * rather than what is being given.
 */
export function assertCanGrant(
  actor: AdminAccess | null,
  granted: Readonly<{
    isOwner: boolean;
    permissions: readonly AdminPermission[];
  }>,
  code:
    | ErrorCode.PERMISSION_NOT_HELD
    | ErrorCode.TARGET_ABOVE_YOU = ErrorCode.PERMISSION_NOT_HELD,
): void {
  if (actor?.isOwner) {
    return;
  }
  const held = new Set(actor?.permissions ?? []);
  if (
    granted.isOwner ||
    granted.permissions.some((permission) => !held.has(permission))
  ) {
    throw new AppError(code);
  }
}
