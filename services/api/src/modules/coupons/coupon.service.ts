import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { DbContext } from '@infra/database/db-context';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import { TransactionRunner } from '@infra/database/transaction-runner';
import type { AppliedCoupon } from './applied-coupon.type';
import { assertCouponUsable } from './assert-coupon-usable';
import { assertWithinLimits } from './assert-within-limits';
import type { Coupon } from './coupon.type';
import type { CouponCart } from './coupon-cart.type';
import { couponDiscountOf } from './coupon-discount-of';
import type { CouponRedemptionRequest } from './coupon-redemption-request.type';
import type { CouponUses } from './coupon-uses.type';
import { LIVE_REDEMPTIONS } from './live-redemptions.constants';
import { toCoupon } from './to-coupon';

/**
 * The coupon engine (CRT-API-3, FR-CRT-04), for the cart and checkout: one coupon per
 * cart and order.
 *
 * - `validate` answers what a code takes off a cart now, or refuses it, in this order:
 *   COUPON_NOT_FOUND (unknown or switched off), COUPON_EXPIRED, COUPON_NOT_APPLICABLE
 *   (not started, another store, no eligible line), COUPON_MIN_ORDER, then
 *   COUPON_LIMIT_REACHED (in all or for this customer). Reads only.
 * - `redeem` records one order's use inside the order's transaction: it locks the
 *   coupon row (`SELECT … FOR UPDATE`), checks it again under the lock (switched off,
 *   ended, the limits), then writes the `coupon_redemptions` row. Two orders taking the
 *   last use queue on the lock: the second counts the first and is
 *   COUPON_LIMIT_REACHED, which rolls its order back.
 *
 * Uses count only orders that are not cancelled (`LIVE_REDEMPTIONS`).
 */
@Injectable()
export class CouponService {
  constructor(
    private readonly db: DbContext,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async validate(cart: CouponCart, userId: string): Promise<AppliedCoupon> {
    const coupon = assertCouponUsable(
      await this.findByCode(cart.code.toUpperCase()),
      this.clock.now(),
    );
    const discount = couponDiscountOf(coupon, cart);
    assertWithinLimits(coupon, await this.usesOf(coupon.id, userId));
    return { code: coupon.code, discount };
  }

  async redeem(redemption: CouponRedemptionRequest): Promise<void> {
    await this.transactions.run(async () => {
      await this.query(
        () => this.db.client.$queryRaw`
          SELECT "id" FROM "coupons" WHERE "code" = ${redemption.code} FOR UPDATE`,
      );
      const coupon = assertCouponUsable(
        await this.findByCode(redemption.code),
        this.clock.now(),
      );
      assertWithinLimits(
        coupon,
        await this.usesOf(coupon.id, redemption.userId),
      );
      await this.query(() =>
        this.db.client.couponRedemption.create({
          data: {
            couponId: coupon.id,
            userId: redemption.userId,
            orderId: redemption.orderId,
            discountHalalas: BigInt(redemption.discount.halalas),
          },
        }),
      );
    });
  }

  private async findByCode(code: string): Promise<Coupon | null> {
    const row = await this.query(() =>
      this.db.client.coupon.findUnique({ where: { code } }),
    );
    return row === null ? null : toCoupon(row);
  }

  private async usesOf(couponId: string, userId: string): Promise<CouponUses> {
    const where = { couponId, ...LIVE_REDEMPTIONS };
    const total = await this.query(() =>
      this.db.client.couponRedemption.count({ where }),
    );
    const byUser = await this.query(() =>
      this.db.client.couponRedemption.count({ where: { ...where, userId } }),
    );
    return { total, byUser };
  }

  private async query<T>(work: () => Promise<T>): Promise<T> {
    try {
      return await work();
    } catch (error) {
      mapPrismaError(error);
    }
  }
}
