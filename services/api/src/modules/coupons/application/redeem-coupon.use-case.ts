import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { assertCouponUsable } from '../domain/assert-coupon-usable';
import { assertWithinLimits } from '../domain/assert-within-limits';
import type { CouponRedemptionRequest } from '../domain/coupon-redemption-request.type';
import {
  COUPON_REPOSITORY,
  type CouponRepository,
} from '../domain/ports/coupon.repository.port';

/**
 * Records one order's use of a coupon, for checkout, inside the order's transaction: the
 * coupon row locked (`lockByCode`), then checked again under the lock (switched off,
 * ended, the limits), then the redemption written. Two orders taking the last use queue
 * on the lock: the second counts the first and is COUPON_LIMIT_REACHED, which rolls its
 * order back. A coupon whose terms changed since the cart was priced (`termsAt`) is
 * COUPON_NOT_APPLICABLE: the discount priced may no longer be its discount, and the
 * customer sees the new one in the cart.
 *
 * The count under the lock sees the other order's use only because each statement of a
 * READ COMMITTED transaction (PostgreSQL's default, and `TransactionRunner`'s) reads what
 * committed before it. Under REPEATABLE READ or SERIALIZABLE it would read the snapshot
 * taken before the lock: run placement at READ COMMITTED (DECISIONS.md, "Coupons").
 */
@Injectable()
export class RedeemCouponUseCase {
  constructor(
    @Inject(COUPON_REPOSITORY) private readonly coupons: CouponRepository,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(redemption: CouponRedemptionRequest): Promise<void> {
    await this.transactions.run(async () => {
      const coupon = assertCouponUsable(
        await this.coupons.lockByCode(redemption.code),
        this.clock.now(),
      );
      if (coupon.updatedAt.getTime() !== redemption.termsAt.getTime()) {
        throw new AppError(ErrorCode.COUPON_NOT_APPLICABLE);
      }
      assertWithinLimits(
        coupon,
        await this.coupons.usesOf(coupon.id, redemption.userId),
      );
      await this.coupons.recordRedemption({
        couponId: coupon.id,
        userId: redemption.userId,
        orderId: redemption.orderId,
        discount: redemption.discount,
      });
    });
  }
}
