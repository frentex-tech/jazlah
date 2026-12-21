import { SetMetadata } from '@nestjs/common';
import type { AdminPermission } from '../auth/admin-permission.type';
import { REQUIRED_PERMISSION } from './required-permission.constants';

/**
 * The admin area a controller or route needs, or several of which any one is enough; the
 * method's wins over the class's. An admin whose role has none of them gets
 * PERMISSION_DENIED (AdminPermissionGuard; `details.permission` is the first). An admin
 * route without one is open to every active staff member (`me`, uploads).
 */
export function RequirePermission(
  ...areas: [AdminPermission, ...AdminPermission[]]
): MethodDecorator & ClassDecorator {
  return SetMetadata(REQUIRED_PERMISSION, areas);
}
