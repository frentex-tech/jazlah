import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { FEATURE_FLAG_READER } from '@common/features/feature-flag-reader.constants';
import type { FeatureFlagReader } from '@common/features/feature-flag-reader.interface';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { assertOrderingOpen } from '../domain/assert-ordering-open';
import type { PricedCart } from '../domain/priced-cart.type';
import {
  CART_CATALOG,
  type CartCatalog,
} from '../domain/ports/cart-catalog.port';
import {
  CART_SETTINGS,
  type CartSettingsSource,
} from '../domain/ports/cart-settings.port';
import {
  CART_REPOSITORY,
  type CartRepository,
} from '../domain/ports/cart.repository.port';
import { assertCookingEnabled } from './assert-cooking-enabled';
import { CartPricer } from './cart-pricer';

/**
 * Sets a line's quantity at today's price (PATCH /v1/customer/cart/items/{id}): the
 * same quantity accepts a changed price. `cookDishId` (undefined: unchanged) sets the
 * line's cook option (KIT-API-1). Refused, nothing changed: ORDERING_PAUSED;
 * FEATURE_DISABLED for a cook dish while kitchens are off; NOT_FOUND for a line not in
 * the cart; SIZE_UNAVAILABLE when its size is switched off; OPTION_NOT_IN_PRODUCT for a
 * new cook dish the product does not offer; PRODUCT_UNAVAILABLE when it can no longer
 * be ordered as chosen for any other reason; COOKING_CART_ISOLATED (`Cart.changeQuantity`).
 * The cart row is locked and the line read under the lock.
 */
@Injectable()
export class UpdateCartItemUseCase {
  constructor(
    @Inject(CART_REPOSITORY) private readonly carts: CartRepository,
    @Inject(CART_CATALOG) private readonly catalog: CartCatalog,
    @Inject(CART_SETTINGS) private readonly settings: CartSettingsSource,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    private readonly pricer: CartPricer,
    @Inject(FEATURE_FLAG_READER) private readonly flags: FeatureFlagReader,
  ) {}

  async execute(
    userId: string,
    lineId: string,
    quantity: number,
    cookDishId?: string | null,
  ): Promise<PricedCart> {
    assertOrderingOpen(await this.settings.current());
    await assertCookingEnabled(this.flags, cookDishId);
    await this.transactions.run(async () => {
      const cart = await this.carts.lockForWrite(userId);
      const line = cart.lineOf(lineId);
      const [quote] = await this.catalog.quote([
        {
          ...line.choice,
          cookDishId:
            cookDishId === undefined ? line.choice.cookDishId : cookDishId,
          quantity,
        },
      ]);
      if (quote.refusals.length > 0 || quote.display === null) {
        throw new AppError(
          quote.refusals.includes('SIZE_UNAVAILABLE')
            ? ErrorCode.SIZE_UNAVAILABLE
            : quote.refusals.includes('OPTION_NOT_IN_PRODUCT') &&
                cookDishId !== undefined &&
                cookDishId !== null
              ? ErrorCode.OPTION_NOT_IN_PRODUCT
              : ErrorCode.PRODUCT_UNAVAILABLE,
        );
      }
      cart.changeQuantity(
        lineId,
        quantity,
        quote.unitPrice,
        quote.display,
        cookDishId,
      );
      await this.carts.save(cart);
    });
    return this.pricer.price(await this.carts.findByUser(userId), userId);
  }
}
