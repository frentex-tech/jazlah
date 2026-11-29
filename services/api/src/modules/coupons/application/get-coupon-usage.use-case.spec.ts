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

describe('GetCouponUsageUseCase', () => {
  it('counts the uses, the customers and the discount, leaving cancelled orders out', async () => {
    const kit = buildCouponsUseCases();
    const { coupon } = await kit.create.execute(NEW, ADMIN);
    kit.coupons.addUse(coupon.id, USER, 1_000);
    kit.coupons.addUse(coupon.id, USER, 500, 'delivered');
    kit.coupons.addUse(coupon.id, OTHER, 2_000, 'confirmed');
    kit.coupons.addUse(coupon.id, 'someone', 9_999, 'cancelled');

    expect(await kit.usage.execute(coupon.id)).toEqual({
      uses: 3,
      distinctCustomers: 2,
      totalDiscount: Money.of(3_500),
    });
  });

  it('answers zero for a coupon nobody used, NOT_FOUND for an unknown one', async () => {
    const kit = buildCouponsUseCases();
    const { coupon } = await kit.create.execute(NEW, ADMIN);

    expect(await kit.usage.execute(coupon.id)).toEqual({
      uses: 0,
      distinctCustomers: 0,
      totalDiscount: Money.zero(),
    });
    expect(await refusal(kit.usage.execute(UNKNOWN))).toMatchObject({
      code: ErrorCode.NOT_FOUND,
    });
  });
});
