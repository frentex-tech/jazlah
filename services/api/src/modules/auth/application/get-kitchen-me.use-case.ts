import { Inject, Injectable, Optional } from '@nestjs/common';
import type { AuthenticatedUser } from '@common/auth/authenticated-user.type';
import { KITCHEN_DIRECTORY } from '@common/auth/kitchen-directory.constants';
import type { KitchenDirectory } from '@common/auth/kitchen-directory.interface';
import { GetCurrentUserUseCase } from './get-current-user.use-case';
import type { KitchenMe } from './kitchen-me.type';

/**
 * The signed-in kitchen user (`GET /v1/kitchen/me`, KIT-API-1): GetCurrentUserUseCase's
 * answer (ACCOUNT_DISABLED, UNAUTHORIZED as there) plus the kitchen of the session
 * (`organisationId` is the kitchen), named by the kitchens module. `kitchen` is null
 * when the session names none, when no kitchens module is bound, or while the
 * `kitchens` flag is off: `me` works with the flag off (contract D-10).
 */
@Injectable()
export class GetKitchenMeUseCase {
  constructor(
    private readonly currentUser: GetCurrentUserUseCase,
    @Optional()
    @Inject(KITCHEN_DIRECTORY)
    private readonly kitchens?: KitchenDirectory,
  ) {}

  async execute(user: AuthenticatedUser): Promise<KitchenMe> {
    const profile = await this.currentUser.execute(user);
    const kitchen =
      user.organisationId === null || this.kitchens === undefined
        ? null
        : await this.kitchens.kitchenOf(user.organisationId);
    return { ...profile, kitchen };
  }
}
