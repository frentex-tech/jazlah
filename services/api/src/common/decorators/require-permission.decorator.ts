import { SetMetadata } from '@nestjs/common';
import type { AdminPermission } from '../auth/admin-permission.type';
import { REQUIRED_PERMISSION } from './required-permission.constants';

/**
 * The admin area a controller or route needs; the method's wins over the class's. An
 * admin whose role lacks it gets PERMISSION_DENIED (AdminPermissionGuard). An admin route
 * without one is open to every active staff member (`me`, uploads).
 */
export function RequirePermission(
  area: AdminPermission,
): MethodDecorator & ClassDecorator {
  return SetMetadata(REQUIRED_PERMISSION, area);
}
