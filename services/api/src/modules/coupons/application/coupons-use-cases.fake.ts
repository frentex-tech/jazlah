import { FixedClock } from '@common/time/fixed-clock.fake';
import { InMemoryAuditLog } from '@infra/audit/in-memory-audit-log.fake';
import type { TransactionRunner } from '@infra/database/transaction-runner';
import { CreateCouponUseCase } from './create-coupon.use-case';
import { GetCouponUsageUseCase } from './get-coupon-usage.use-case';
import { GetCouponUseCase } from './get-coupon.use-case';
import { ListCouponsUseCase } from './list-coupons.use-case';
import { RedeemCouponUseCase } from './redeem-coupon.use-case';
import { UpdateCouponUseCase } from './update-coupon.use-case';
import { ValidateCouponUseCase } from './validate-coupon.use-case';
import { InMemoryCouponRepository } from '../domain/fakes/in-memory-coupon.repository.fake';

/** The moment of the coupons unit tests. */
export const COUPONS_NOW = new Date('2026-11-29T12:00:00.000Z');

/**
 * Every coupons use case on the in-memory repository, audit log and a fixed clock, for
 * the unit tests (excluded from the build). The fake transaction puts the rows and the
 * audit entries back when the work throws, as a rollback would.
 */
export function buildCouponsUseCases() {
  const clock = new FixedClock(COUPONS_NOW);
  const coupons = new InMemoryCouponRepository(() => clock.now());
  const audit = new InMemoryAuditLog();
  const transactions: Pick<TransactionRunner, 'run'> = {
    async run<T>(work: () => Promise<T>): Promise<T> {
      const before = {
        rows: coupons.rows,
        redemptions: coupons.redemptions,
        audit: audit.rows,
      };
      try {
        return await work();
      } catch (error) {
        coupons.rows = before.rows;
        coupons.redemptions = before.redemptions;
        audit.rows = before.audit;
        throw error;
      }
    },
  };
  const get = new GetCouponUseCase(coupons, clock);
  return {
    clock,
    coupons,
    audit,
    list: new ListCouponsUseCase(coupons, clock),
    get,
    usage: new GetCouponUsageUseCase(coupons),
    create: new CreateCouponUseCase(coupons, transactions, audit, clock),
    update: new UpdateCouponUseCase(coupons, transactions, audit, get),
    validate: new ValidateCouponUseCase(coupons, clock),
    redeem: new RedeemCouponUseCase(coupons, transactions, clock),
  };
}
