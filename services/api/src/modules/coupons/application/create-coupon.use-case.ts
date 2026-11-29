import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { TransactionRunner } from '@infra/database/transaction-runner';
import type { AdminCoupon } from '../domain/admin-coupon.type';
import { assertCouponTerms } from '../domain/assert-coupon-terms';
import { COUPON_AUDIT } from '../domain/coupon-audit-actions.constants';
import { couponStatusOf } from '../domain/coupon-status-of';
import type { NewCoupon } from '../domain/new-coupon.type';
import {
  COUPON_REPOSITORY,
  type CouponRepository,
} from '../domain/ports/coupon.repository.port';

/**
 * An admin adds a coupon (POST /v1/admin/coupons), audited in its transaction.
 * VALIDATION_FAILED (`percent` on `value`, `endBeforeStart` on `endsAt`), nothing saved;
 * COUPON_CODE_TAKEN for a code in use in any case.
 */
@Injectable()
export class CreateCouponUseCase {
  constructor(
    @Inject(COUPON_REPOSITORY) private readonly coupons: CouponRepository,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(AuditLogWriter)
    private readonly audit: Pick<AuditLogWriter, 'write'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(coupon: NewCoupon, actorId: string): Promise<AdminCoupon> {
    assertCouponTerms(coupon);
    const created = await this.transactions.run(async () => {
      const saved = await this.coupons.create(coupon);
      await this.audit.write({
        actorId,
        ...COUPON_AUDIT.created,
        entityId: saved.id,
        metadata: { code: saved.code, isActive: saved.isActive },
      });
      return saved;
    });
    return {
      coupon: created,
      status: couponStatusOf(created, this.clock.now()),
      usageCount: 0,
    };
  }
}
