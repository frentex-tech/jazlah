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

async function priced(changes: Partial<NewCoupon> = {}) {
  const kit = buildCouponsUseCases();
  const { coupon } = await kit.create.execute({ ...NEW, ...changes }, ADMIN);
  const redemption = (orderId: string, userId = USER) => ({
    code: 'JAZLA10',
    userId,
    orderId,
    discount: Money.of(2_000),
    termsAt: coupon.updatedAt,
  });
  return { kit, coupon, redemption };
}

describe('RedeemCouponUseCase', () => {
  it('locks the coupon row and records the use', async () => {
    const { kit, coupon, redemption } = await priced();

    await kit.redeem.execute(redemption('o1'));

    expect(kit.coupons.locks).toBe(1);
    expect(kit.coupons.redemptions).toEqual([
      {
        couponId: coupon.id,
        userId: USER,
        orderId: 'o1',
        discount: Money.of(2_000),
        orderStatus: 'new',
      },
    ]);
  });

  it('refuses the use past the limit under the lock, recording nothing', async () => {
    const { kit, redemption } = await priced({ usageLimit: 1 });
    await kit.redeem.execute(redemption('o1'));

    expect(
      await refusal(kit.redeem.execute(redemption('o2', OTHER))),
    ).toMatchObject({ code: ErrorCode.COUPON_LIMIT_REACHED });
    expect(kit.coupons.redemptions).toHaveLength(1);
  });

  it('refuses a coupon switched off, ended or changed since the cart was priced', async () => {
    const off = await priced();
    await off.kit.update.execute(off.coupon.id, { isActive: false }, ADMIN);
    expect(
      await refusal(off.kit.redeem.execute(off.redemption('o1'))),
    ).toMatchObject({ code: ErrorCode.COUPON_NOT_FOUND });

    const ended = await priced();
    ended.kit.clock.set(NEW.endsAt);
    expect(
      await refusal(ended.kit.redeem.execute(ended.redemption('o1'))),
    ).toMatchObject({ code: ErrorCode.COUPON_EXPIRED });

    const changed = await priced();
    changed.kit.clock.set(new Date(COUPONS_NOW.getTime() + 60_000));
    await changed.kit.update.execute(changed.coupon.id, { value: 50 }, ADMIN);
    expect(
      await refusal(changed.kit.redeem.execute(changed.redemption('o1'))),
    ).toMatchObject({ code: ErrorCode.COUPON_NOT_APPLICABLE });
    expect(changed.kit.coupons.redemptions).toEqual([]);
  });
});
