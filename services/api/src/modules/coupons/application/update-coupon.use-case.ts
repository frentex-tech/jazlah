import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { TransactionRunner } from '@infra/database/transaction-runner';
import type { AdminCoupon } from '../domain/admin-coupon.type';
import { assertCouponTerms } from '../domain/assert-coupon-terms';
import { changedFieldsOf } from '../domain/changed-fields-of';
import { COUPON_AUDIT } from '../domain/coupon-audit-actions.constants';
import type { CouponChanges } from '../domain/coupon-changes.type';
import {
  COUPON_REPOSITORY,
  type CouponRepository,
} from '../domain/ports/coupon.repository.port';
import { withCouponChanges } from '../domain/with-coupon-changes';
import { GetCouponUseCase } from './get-coupon.use-case';

/**
 * An admin changes a coupon (PATCH /v1/admin/coupons/{id}): only the fields given, under
 * the coupon's row lock, audited with their names; `{ isActive: false }` switches it
 * off. The rules are checked on the coupon as it will be. NOT_FOUND; VALIDATION_FAILED;
 * COUPON_CODE_TAKEN.
 */
@Injectable()
export class UpdateCouponUseCase {
  constructor(
    @Inject(COUPON_REPOSITORY) private readonly coupons: CouponRepository,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(AuditLogWriter)
    private readonly audit: Pick<AuditLogWriter, 'write'>,
    @Inject(GetCouponUseCase)
    private readonly getCoupon: Pick<GetCouponUseCase, 'execute'>,
  ) {}

  async execute(
    id: string,
    changes: CouponChanges,
    actorId: string,
  ): Promise<AdminCoupon> {
    await this.transactions.run(async () => {
      const coupon = await this.coupons.lockById(id);
      if (coupon === null) {
        throw new AppError(ErrorCode.NOT_FOUND);
      }
      const next = withCouponChanges(coupon, changes);
      assertCouponTerms(next);
      await this.coupons.update(id, next);
      await this.audit.write({
        actorId,
        ...COUPON_AUDIT.updated,
        entityId: id,
        metadata: {
          changed: changedFieldsOf(changes).join(','),
          isActive: changes.isActive ?? null,
        },
      });
    });
    return this.getCoupon.execute(id);
  }
}
