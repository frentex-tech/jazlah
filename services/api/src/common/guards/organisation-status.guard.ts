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
import type { AuthenticatedUser } from '../auth/authenticated-user.type';
import { CUSTOMER_STATUS_CHECKER } from '../auth/customer-status-checker.constants';
import type { CustomerStatusChecker } from '../auth/customer-status-checker.interface';
import { KITCHEN_ACCESS_CHECKER } from '../auth/kitchen-access-checker.constants';
import type { KitchenAccessChecker } from '../auth/kitchen-access-checker.interface';
import { resolveRouteAudience } from '../auth/resolve-route-audience';
import { VENDOR_STATUS_CHECKER } from '../auth/vendor-status-checker.constants';
import type { VendorStatusChecker } from '../auth/vendor-status-checker.interface';
import { PUBLIC_ROUTE } from '../decorators/public-route.constants';
import { AppError } from '../errors/app-error';
import { ErrorCode } from '../errors/error-code.enum';

/**
 * The second global guard: on every route whose audience is `vendor`, the vendor the
 * signed-in user works for (the token's organisation) must not be suspended, or the
 * request gets 403 VENDOR_SUSPENDED. It asks the VendorStatusChecker the vendors module
 * binds, on each request, so a suspension takes effect at once. Other audiences pass
 * untouched, but customers: on every `customer` route a signed-in customer an admin
 * blocked gets 403 ACCOUNT_DISABLED, read on each request so a block takes effect at once
 * (QA2 A-24). The same for kitchens: on every `kitchen` route a signed-in kitchen user whose
 * access was deactivated gets 403 ACCOUNT_DISABLED at once (contract kitchens.md §5.8).
 *
 * Nothing skips it: there is no decorator to turn it off. It denies (FORBIDDEN, with an
 * error log) a vendor route that reaches it without a signed-in vendor (a route marked
 * `@Public()`, which VendorRouteCheck refuses at startup) and every vendor route while
 * no checker is bound (which VendorRouteCheck also refuses).
 *
 * Registered as APP_GUARD by the auth module right after the authentication guard, so it
 * runs after authentication and after the rate limits (`http.md`, "Guard order").
 */
@Injectable()
export class OrganisationStatusGuard implements CanActivate {
  private readonly logger = new Logger(OrganisationStatusGuard.name);

  constructor(
    private readonly reflector: Reflector,
    @Optional()
    @Inject(VENDOR_STATUS_CHECKER)
    private readonly vendors?: VendorStatusChecker,
    @Optional()
    @Inject(CUSTOMER_STATUS_CHECKER)
    private readonly customers?: CustomerStatusChecker,
    @Optional()
    @Inject(KITCHEN_ACCESS_CHECKER)
    private readonly kitchens?: KitchenAccessChecker,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const controller = context.getClass();
    const audience = resolveRouteAudience(
      this.reflector.get<unknown>(PATH_METADATA, controller),
    );
    if (audience === 'customer') {
      await this.assertCustomerActive(context);
      return true;
    }
    if (audience === 'kitchen') {
      await this.assertKitchenActive(context);
      return true;
    }
    if (audience !== 'vendor') {
      return true;
    }
    const handler = context.getHandler();
    const user = context
      .switchToHttp()
      .getRequest<{ user?: AuthenticatedUser }>().user;
    const denial = this.misconfiguration(context, user);
    if (denial !== null) {
      this.logger.error(
        { controller: controller.name, handler: handler.name },
        `Vendor route denied: ${denial}`,
      );
      throw new AppError(ErrorCode.FORBIDDEN);
    }
    if (
      this.vendors !== undefined &&
      user?.organisationId != null &&
      (await this.vendors.isSuspended(user.organisationId))
    ) {
      throw new AppError(ErrorCode.VENDOR_SUSPENDED);
    }
    return true;
  }

  /** ACCOUNT_DISABLED for a signed-in customer an admin blocked. */
  private async assertCustomerActive(context: ExecutionContext): Promise<void> {
    const user = context
      .switchToHttp()
      .getRequest<{ user?: AuthenticatedUser }>().user;
    if (
      this.customers !== undefined &&
      user?.audience === 'customer' &&
      (await this.customers.isBlocked(user.userId))
    ) {
      throw new AppError(ErrorCode.ACCOUNT_DISABLED);
    }
  }

  /** ACCOUNT_DISABLED for a signed-in kitchen user whose access to the token's kitchen is off. */
  private async assertKitchenActive(context: ExecutionContext): Promise<void> {
    const user = context
      .switchToHttp()
      .getRequest<{ user?: AuthenticatedUser }>().user;
    if (
      this.kitchens !== undefined &&
      user?.audience === 'kitchen' &&
      (user.organisationId === null ||
        !(await this.kitchens.isActive(user.userId, user.organisationId)))
    ) {
      throw new AppError(ErrorCode.ACCOUNT_DISABLED);
    }
  }

  /** Why a vendor route cannot be checked, or null when it can. */
  private misconfiguration(
    context: ExecutionContext,
    user: AuthenticatedUser | undefined,
  ): string | null {
    if (
      this.reflector.getAllAndOverride<boolean | undefined>(PUBLIC_ROUTE, [
        context.getHandler(),
        context.getClass(),
      ]) === true
    ) {
      return 'it is marked @Public()';
    }
    if (this.vendors === undefined) {
      return 'no VendorStatusChecker is bound';
    }
    if (user?.audience !== 'vendor' || user.organisationId === null) {
      return 'no signed-in vendor reached it';
    }
    return null;
  }
}
