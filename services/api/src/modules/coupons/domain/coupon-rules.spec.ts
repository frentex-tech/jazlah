import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import { assertCouponTerms } from './assert-coupon-terms';
import { assertCouponUsable } from './assert-coupon-usable';
import { assertWithinLimits } from './assert-within-limits';
import type { CouponCart } from './coupon-cart.type';
import { couponDiscountOf } from './coupon-discount-of';
import { couponStatusOf } from './coupon-status-of';
import { testCoupon } from './fakes/coupon-test-data.fake';

const NOW = new Date('2026-11-29T12:00:00.000Z');

function cart(overrides: Partial<CouponCart> = {}): CouponCart {
  const lines = overrides.lines ?? [
    { categoryId: 'lamb', total: Money.of(15_000) },
    { categoryId: 'beef', total: Money.of(5_000) },
  ];
  return {
    code: 'jazla10',
    vendorId: 'vendor-1',
    subtotal: Money.sum(lines.map((line) => line.total)),
    lines,
    ...overrides,
  };
}

function refusal(work: () => unknown): unknown {
  try {
    work();
  } catch (error) {
    return error instanceof AppError
      ? { code: error.code, details: error.details }
      : error;
  }
  return 'no error';
}

describe('couponStatusOf', () => {
  it('is inactive first, then scheduled, expired, else active', () => {
    const coupon = testCoupon();
    expect(couponStatusOf({ ...coupon, isActive: false }, NOW)).toBe(
      'inactive',
    );
    expect(
      couponStatusOf(
        { ...coupon, isActive: false, startsAt: new Date('2027-01-01') },
        NOW,
      ),
    ).toBe('inactive');
    expect(couponStatusOf(coupon, new Date('2026-10-31T23:59:59Z'))).toBe(
      'scheduled',
    );
    expect(couponStatusOf(coupon, coupon.startsAt)).toBe('active');
    expect(couponStatusOf(coupon, coupon.endsAt)).toBe('expired');
    expect(couponStatusOf(coupon, NOW)).toBe('active');
  });
});

describe('assertCouponUsable', () => {
  it('returns an active coupon', () => {
    const coupon = testCoupon();
    expect(assertCouponUsable(coupon, NOW)).toBe(coupon);
  });

  it('is COUPON_NOT_FOUND for none or a switched-off one', () => {
    expect(refusal(() => assertCouponUsable(null, NOW))).toMatchObject({
      code: ErrorCode.COUPON_NOT_FOUND,
    });
    expect(
      refusal(() => assertCouponUsable(testCoupon({ isActive: false }), NOW)),
    ).toMatchObject({ code: ErrorCode.COUPON_NOT_FOUND });
  });

  it('is COUPON_EXPIRED from its end, COUPON_NOT_APPLICABLE before its start', () => {
    expect(
      refusal(() => assertCouponUsable(testCoupon({ endsAt: NOW }), NOW)),
    ).toMatchObject({ code: ErrorCode.COUPON_EXPIRED });
    expect(
      refusal(() =>
        assertCouponUsable(
          testCoupon({ startsAt: new Date('2026-11-29T12:00:00.001Z') }),
          NOW,
        ),
      ),
    ).toMatchObject({ code: ErrorCode.COUPON_NOT_APPLICABLE });
  });
});

describe('couponDiscountOf', () => {
  it('takes a percent of the whole subtotal for an unscoped coupon', () => {
    expect(couponDiscountOf(testCoupon(), cart()).halalas).toBe(2_000);
  });

  it('rounds a percent down to the halala, even past half', () => {
    const lines = [{ categoryId: 'lamb', total: Money.of(999) }];
    // 10% of 999 = 99.9 -> 99; 15% of 999 = 149.85 -> 149
    expect(couponDiscountOf(testCoupon(), cart({ lines })).halalas).toBe(99);
    expect(
      couponDiscountOf(testCoupon({ value: 15 }), cart({ lines })).halalas,
    ).toBe(149);
  });

  it('takes nothing from one halala at 10%, and the halala at 100%', () => {
    const lines = [{ categoryId: 'lamb', total: Money.of(1) }];
    expect(couponDiscountOf(testCoupon(), cart({ lines })).halalas).toBe(0);
    expect(
      couponDiscountOf(testCoupon({ value: 100 }), cart({ lines })).halalas,
    ).toBe(1);
  });

  it('caps a percent at maxDiscount', () => {
    expect(
      couponDiscountOf(
        testCoupon({ value: 50, maxDiscount: Money.of(3_000) }),
        cart(),
      ).halalas,
    ).toBe(3_000);
    expect(
      couponDiscountOf(
        testCoupon({ value: 10, maxDiscount: Money.of(3_000) }),
        cart(),
      ).halalas,
    ).toBe(2_000);
  });

  it('takes a fixed amount, at most the eligible lines, ignoring maxDiscount', () => {
    expect(
      couponDiscountOf(
        testCoupon({ type: 'fixed', value: 2_000, maxDiscount: Money.of(1) }),
        cart(),
      ).halalas,
    ).toBe(2_000);
    expect(
      couponDiscountOf(
        testCoupon({ type: 'fixed', value: 50_000, categoryIds: ['beef'] }),
        cart(),
      ).halalas,
    ).toBe(5_000);
  });

  it('discounts only the lines of its categories', () => {
    expect(
      couponDiscountOf(testCoupon({ categoryIds: ['lamb'] }), cart()).halalas,
    ).toBe(1_500);
  });

  it('is COUPON_NOT_APPLICABLE for another store or no eligible line', () => {
    expect(
      refusal(() =>
        couponDiscountOf(testCoupon({ vendorIds: ['vendor-2'] }), cart()),
      ),
    ).toMatchObject({ code: ErrorCode.COUPON_NOT_APPLICABLE });
    expect(
      refusal(() =>
        couponDiscountOf(testCoupon({ categoryIds: ['chicken'] }), cart()),
      ),
    ).toMatchObject({ code: ErrorCode.COUPON_NOT_APPLICABLE });
    expect(
      refusal(() =>
        couponDiscountOf(
          testCoupon({ categoryIds: ['lamb'] }),
          cart({ lines: [{ categoryId: null, total: Money.of(5_000) }] }),
        ),
      ),
    ).toMatchObject({ code: ErrorCode.COUPON_NOT_APPLICABLE });
    expect(
      couponDiscountOf(testCoupon({ vendorIds: ['vendor-1'] }), cart()).halalas,
    ).toBe(2_000);
  });

  it('is COUPON_MIN_ORDER with the minimum when the whole subtotal is under it', () => {
    expect(
      refusal(() =>
        couponDiscountOf(testCoupon({ minOrder: Money.of(20_001) }), cart()),
      ),
    ).toEqual({
      code: ErrorCode.COUPON_MIN_ORDER,
      details: { minOrderHalalas: 20_001 },
    });
    // The minimum compares the whole subtotal, not only the eligible lines.
    expect(
      couponDiscountOf(
        testCoupon({ minOrder: Money.of(20_000), categoryIds: ['beef'] }),
        cart(),
      ).halalas,
    ).toBe(500);
  });
});

describe('assertWithinLimits', () => {
  it('lets a use below both limits, or with none', () => {
    expect(
      refusal(() =>
        assertWithinLimits(
          { usageLimit: null, perUserLimit: null },
          {
            total: 1_000,
            byUser: 1_000,
          },
        ),
      ),
    ).toBe('no error');
    expect(
      refusal(() =>
        assertWithinLimits(
          { usageLimit: 2, perUserLimit: 2 },
          {
            total: 1,
            byUser: 1,
          },
        ),
      ),
    ).toBe('no error');
  });

  it('is COUPON_LIMIT_REACHED at the limit in all or for this customer', () => {
    expect(
      refusal(() =>
        assertWithinLimits(
          { usageLimit: 1, perUserLimit: null },
          {
            total: 1,
            byUser: 0,
          },
        ),
      ),
    ).toMatchObject({ code: ErrorCode.COUPON_LIMIT_REACHED });
    expect(
      refusal(() =>
        assertWithinLimits(
          { usageLimit: null, perUserLimit: 1 },
          {
            total: 5,
            byUser: 1,
          },
        ),
      ),
    ).toMatchObject({ code: ErrorCode.COUPON_LIMIT_REACHED });
  });
});

describe('assertCouponTerms', () => {
  it('accepts 100% and a fixed value above 100', () => {
    expect(refusal(() => assertCouponTerms(testCoupon({ value: 100 })))).toBe(
      'no error',
    );
    expect(
      refusal(() =>
        assertCouponTerms(testCoupon({ type: 'fixed', value: 2_000 })),
      ),
    ).toBe('no error');
  });

  it('refuses a percent above 100 and an end not after the start, both at once', () => {
    const coupon = testCoupon();
    expect(
      refusal(() =>
        assertCouponTerms({
          ...coupon,
          value: 101,
          endsAt: coupon.startsAt,
        }),
      ),
    ).toEqual({
      code: ErrorCode.VALIDATION_FAILED,
      details: [
        { field: 'value', constraints: ['percent'] },
        { field: 'endsAt', constraints: ['endBeforeStart'] },
      ],
    });
  });
});
