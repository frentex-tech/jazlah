import { Inject, Injectable } from '@nestjs/common';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { assertOrderingOpen } from '../domain/assert-ordering-open';
import type { PricedCart } from '../domain/priced-cart.type';
import {
  CART_SETTINGS,
  type CartSettingsSource,
} from '../domain/ports/cart-settings.port';
import {
  CART_REPOSITORY,
  type CartRepository,
} from '../domain/ports/cart.repository.port';
import { CartPricer } from './cart-pricer';

/** Removes the cart's coupon (DELETE /v1/customer/cart/coupon); none applied changes nothing. Refused: ORDERING_PAUSED. */
@Injectable()
export class RemoveCartCouponUseCase {
  constructor(
    @Inject(CART_REPOSITORY) private readonly carts: CartRepository,
    @Inject(CART_SETTINGS) private readonly settings: CartSettingsSource,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    private readonly pricer: CartPricer,
  ) {}

  async execute(userId: string): Promise<PricedCart> {
    assertOrderingOpen(await this.settings.current());
    await this.transactions.run(async () => {
      const cart = await this.carts.lockForWrite(userId);
      cart.removeCoupon();
      await this.carts.save(cart);
    });
    return this.pricer.price(await this.carts.findByUser(userId), userId);
  }
}
