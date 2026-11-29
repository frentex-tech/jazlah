import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import { AppError } from '@common/errors/app-error';
import { testCoupon } from '../domain/fakes/coupon-test-data.fake';
import { buildCouponsUseCases, COUPONS_NOW } from './coupons-use-cases.fake';
import type { NewCoupon } from '../domain/new-coupon.type';

const ADMIN = '00000000-0000-4000-8000-0000000000ad';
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

const CART = {
  code: 'jazla10',
  vendorId: 'vendor-1',
  subtotal: Money.of(20_000),
  lines: [{ categoryId: 'lamb', total: Money.of(20_000) }],
};

describe('ValidateCouponUseCase', () => {
  it('finds the code in any case and answers what it takes off, with its terms’ time', async () => {
    const kit = buildCouponsUseCases();
    const { coupon } = await kit.create.execute(NEW, ADMIN);

    expect(await kit.validate.execute(CART, USER)).toEqual({
      code: 'JAZLA10',
      discount: Money.of(2_000),
      termsAt: coupon.updatedAt,
    });
  });

  it('is COUPON_NOT_FOUND for an unknown code', async () => {
    const kit = buildCouponsUseCases();
    expect(
      await refusal(kit.validate.execute({ ...CART, code: 'NOPE' }, USER)),
    ).toMatchObject({ code: ErrorCode.COUPON_NOT_FOUND });
  });

  it('checks the coupon itself before its limits', async () => {
    const kit = buildCouponsUseCases();
    const { coupon } = await kit.create.execute(
      { ...NEW, usageLimit: 1, endsAt: COUPONS_NOW },
      ADMIN,
    );
    kit.coupons.addUse(coupon.id, OTHER, 1);

    expect(await refusal(kit.validate.execute(CART, USER))).toMatchObject({
      code: ErrorCode.COUPON_EXPIRED,
    });
  });

  it('is COUPON_LIMIT_REACHED in all and for this customer, counting no cancelled order', async () => {
    const kit = buildCouponsUseCases();
    const { coupon } = await kit.create.execute(
      { ...NEW, usageLimit: 2, perUserLimit: 1 },
      ADMIN,
    );
    kit.coupons.addUse(coupon.id, USER, 1, 'cancelled');
    kit.coupons.addUse(coupon.id, OTHER, 1);
    expect(await refusal(kit.validate.execute(CART, USER))).toBe('resolved');

    kit.coupons.addUse(coupon.id, USER, 1, 'delivered');
    expect(await refusal(kit.validate.execute(CART, USER))).toMatchObject({
      code: ErrorCode.COUPON_LIMIT_REACHED,
    });
  });
});
