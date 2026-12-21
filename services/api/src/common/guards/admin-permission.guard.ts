import {
  Inject,
  Injectable,
  Logger,
  Optional,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { PATH_METADATA } from '@nestjs/common/constants';
import { Reflector } from '@nestjs/core';
import { ADMIN_ACCESS_READER } from '../auth/admin-access-reader.constants';
import type { AdminAccessReader } from '../auth/admin-access-reader.interface';
import type { AdminPermission } from '../auth/admin-permission.type';
import type { AuthenticatedUser } from '../auth/authenticated-user.type';
import { resolveRouteAudience } from '../auth/resolve-route-audience';
import { PUBLIC_ROUTE } from '../decorators/public-route.constants';
import { REQUIRED_PERMISSION } from '../decorators/required-permission.constants';
import { AppError } from '../errors/app-error';
import { ErrorCode } from '../errors/error-code.enum';

/**
 * The third global guard: on every admin route, the signed-in admin must be an active
 * staff member (else PERMISSION_DENIED: deactivated), and their role must allow the route's area
 * (`@RequirePermission`, any one of its areas; else PERMISSION_DENIED with `details.permission`, the first), which an
 * owner always does.
 * It asks the AdminAccessReader the staff module binds on each request, so a role change
 * or a deactivation applies at once. Other audiences, and admin routes marked
 * `@Public()`, pass untouched. With no reader bound every admin route is denied
 * (FORBIDDEN, with an error log).
 *
 * Registered as APP_GUARD by the auth module after the organisation status guard.
 */
@Injectable()
export class AdminPermissionGuard implements CanActivate {
  private readonly logger = new Logger(AdminPermissionGuard.name);

  constructor(
    private readonly reflector: Reflector,
    @Optional()
    @Inject(ADMIN_ACCESS_READER)
    private readonly reader?: AdminAccessReader,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const targets = [context.getHandler(), context.getClass()];
    if (
      resolveRouteAudience(
        this.reflector.get<unknown>(PATH_METADATA, context.getClass()),
      ) !== 'admin' ||
      this.reflector.getAllAndOverride<boolean | undefined>(
        PUBLIC_ROUTE,
        targets,
      ) === true
    ) {
      return true;
    }
    const user = context
      .switchToHttp()
      .getRequest<{ user?: AuthenticatedUser }>().user;
    if (this.reader === undefined || user?.audience !== 'admin') {
      this.logger.error(
        { controller: context.getClass().name },
        'Admin route denied: no AdminAccessReader is bound or no signed-in admin reached it',
      );
      throw new AppError(ErrorCode.FORBIDDEN);
    }
    const access = await this.reader.accessOf(user.userId);
    const areas = this.reflector.getAllAndOverride<
      readonly AdminPermission[] | undefined
    >(REQUIRED_PERMISSION, targets);
    if (access === null) {
      throw new AppError(ErrorCode.PERMISSION_DENIED);
    }
    if (
      areas !== undefined &&
      !areas.some((area) => access.permissions.includes(area))
    ) {
      throw new AppError(ErrorCode.PERMISSION_DENIED, {
        details: { permission: areas[0] },
      });
    }
    return true;
  }
}
