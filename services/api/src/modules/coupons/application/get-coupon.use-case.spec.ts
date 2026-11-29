import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import { AppError } from '@common/errors/app-error';
import { testCoupon } from '../domain/fakes/coupon-test-data.fake';
import { buildCouponsUseCases } from './coupons-use-cases.fake';
import type { NewCoupon } from '../domain/new-coupon.type';

const ADMIN = '00000000-0000-4000-8000-0000000000ad';
const UNKNOWN = '00000000-0000-4000-8000-0000000000ff';
const USER = '00000000-0000-4000-8000-0000000000c1';
const OTHER = '00000000-0000-4000-8000-0000000000c2';
const NEW: NewCoupon = testCoupon({
  usageLimit: 5,
  maxDiscount: Money.of(5_000),
});

async function refusal(work: Promise<unknown>): Promise<unknown> {
  return work.then(
    () => 'resolved',
    (error: unknown) =>
      error instanceof AppError
        ? { code: error.code, details: error.details }
        : error,
  );
}

describe('GetCouponUseCase', () => {
  it('works the state and uses out at each read, leaving cancelled orders out', async () => {
    const kit = buildCouponsUseCases();
    const { coupon } = await kit.create.execute(NEW, ADMIN);
    kit.coupons.addUse(coupon.id, USER, 100);
    kit.coupons.addUse(coupon.id, OTHER, 100, 'cancelled');

    expect(await kit.get.execute(coupon.id)).toMatchObject({
      status: 'active',
      usageCount: 1,
    });
    kit.clock.set(new Date('2026-10-15T00:00:00.000Z'));
    expect((await kit.get.execute(coupon.id)).status).toBe('scheduled');
    kit.clock.set(NEW.endsAt);
    expect((await kit.get.execute(coupon.id)).status).toBe('expired');
  });

  it('is NOT_FOUND for an unknown coupon', async () => {
    const kit = buildCouponsUseCases();
    expect(await refusal(kit.get.execute(UNKNOWN))).toMatchObject({
      code: ErrorCode.NOT_FOUND,
    });
  });
});
