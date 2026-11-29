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

/**
 * Applies a coupon to the cart (POST /v1/customer/cart/coupon, CRT-API-3), replacing
 * any, under the cart's row lock. Refused: ORDERING_PAUSED; CART_EMPTY; the coupon
 * engine's refusals (COUPON_NOT_FOUND, COUPON_EXPIRED, COUPON_NOT_APPLICABLE,
 * COUPON_MIN_ORDER, COUPON_LIMIT_REACHED), with nothing saved.
 */
@Injectable()
export class ApplyCartCouponUseCase {
  constructor(
    @Inject(CART_REPOSITORY) private readonly carts: CartRepository,
    @Inject(CART_SETTINGS) private readonly settings: CartSettingsSource,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    private readonly pricer: CartPricer,
  ) {}

  async execute(userId: string, code: string): Promise<PricedCart> {
    assertOrderingOpen(await this.settings.current());
    return this.transactions.run(async () => {
      const cart = await this.carts.lockForWrite(userId);
      cart.applyCoupon(code.toUpperCase());
      const priced = await this.pricer.price(cart, userId);
      if (priced.couponRefusal !== null) {
        throw priced.couponRefusal;
      }
      await this.carts.save(cart);
      return priced;
    });
  }
}
