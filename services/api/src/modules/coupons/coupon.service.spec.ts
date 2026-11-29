import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import type { DbContext } from '@infra/database/db-context';
import { CouponService } from './coupon.service';
import { InMemoryCouponsClient } from './in-memory-coupons-client.fake';

const NOW = new Date('2026-11-29T12:00:00.000Z');
const USER = '00000000-0000-4000-8000-0000000000c1';
const OTHER = '00000000-0000-4000-8000-0000000000c2';
const CART = {
  code: 'jazla10',
  vendorId: 'vendor-1',
  subtotal: Money.of(20_000),
  lines: [{ categoryId: 'lamb', total: Money.of(20_000) }],
};

function setUp(coupon: Partial<InMemoryCouponsClient['coupons'][number]> = {}) {
  const client = new InMemoryCouponsClient();
  client.coupons.push({
    id: 'coupon-1',
    code: 'JAZLA10',
    type: 'percent',
    value: 10,
    maxDiscountHalalas: null,
    minOrderHalalas: null,
    vendorIds: [],
    categoryIds: [],
    startsAt: new Date('2026-11-01T00:00:00.000Z'),
    endsAt: new Date('2026-12-31T00:00:00.000Z'),
    usageLimit: null,
    perUserLimit: null,
    isActive: true,
    createdAt: NOW,
    updatedAt: NOW,
    ...coupon,
  });
  const service = new CouponService(
    { client } as unknown as DbContext,
    { run: <T>(work: () => Promise<T>) => work() },
    { now: () => NOW },
  );
  return { client, service };
}

const redemption = (orderId: string, userId = USER) => ({
  code: 'JAZLA10',
  userId,
  orderId,
  discount: Money.of(2_000),
});

async function codeOf(work: Promise<unknown>): Promise<unknown> {
  return work.then(
    () => 'resolved',
    (error: unknown) => (error instanceof AppError ? error.code : error),
  );
}

describe('CouponService.validate', () => {
  it('finds the code in any case and answers what it takes off', async () => {
    const { service } = setUp();

    expect(await service.validate(CART, USER)).toEqual({
      code: 'JAZLA10',
      discount: Money.of(2_000),
    });
  });

  it('is COUPON_NOT_FOUND for an unknown code', async () => {
    const { service } = setUp();
    expect(
      await codeOf(service.validate({ ...CART, code: 'NOPE' }, USER)),
    ).toBe(ErrorCode.COUPON_NOT_FOUND);
  });

  it('checks the coupon itself before its limits', async () => {
    const { service, client } = setUp({ usageLimit: 1, endsAt: NOW });
    client.redemptions.push({
      couponId: 'coupon-1',
      userId: OTHER,
      orderId: 'o1',
      discountHalalas: 1n,
      orderStatus: 'new',
    });
    expect(await codeOf(service.validate(CART, USER))).toBe(
      ErrorCode.COUPON_EXPIRED,
    );
  });

  it('is COUPON_LIMIT_REACHED in all and for this customer, counting no cancelled order', async () => {
    const { service, client } = setUp({ usageLimit: 2, perUserLimit: 1 });
    client.redemptions.push(
      {
        couponId: 'coupon-1',
        userId: USER,
        orderId: 'o1',
        discountHalalas: 1n,
        orderStatus: 'cancelled',
      },
      {
        couponId: 'coupon-1',
        userId: OTHER,
        orderId: 'o2',
        discountHalalas: 1n,
        orderStatus: 'new',
      },
    );
    expect(await codeOf(service.validate(CART, USER))).toBe('resolved');

    client.redemptions.push({
      couponId: 'coupon-1',
      userId: USER,
      orderId: 'o3',
      discountHalalas: 1n,
      orderStatus: 'delivered',
    });
    expect(await codeOf(service.validate(CART, USER))).toBe(
      ErrorCode.COUPON_LIMIT_REACHED,
    );
  });
});

describe('CouponService.redeem', () => {
  it('locks the coupon row and records the use', async () => {
    const { service, client } = setUp();

    await service.redeem(redemption('o1'));

    expect(client.locks).toBe(1);
    expect(client.redemptions).toEqual([
      {
        couponId: 'coupon-1',
        userId: USER,
        orderId: 'o1',
        discountHalalas: 2_000n,
        orderStatus: 'new',
      },
    ]);
  });

  it('refuses the use past the limit under the lock, recording nothing', async () => {
    const { service, client } = setUp({ usageLimit: 1 });
    await service.redeem(redemption('o1'));

    expect(await codeOf(service.redeem(redemption('o2', OTHER)))).toBe(
      ErrorCode.COUPON_LIMIT_REACHED,
    );
    expect(client.redemptions).toHaveLength(1);
  });

  it('refuses a coupon switched off or ended since the cart was priced', async () => {
    const off = setUp({ isActive: false });
    expect(await codeOf(off.service.redeem(redemption('o1')))).toBe(
      ErrorCode.COUPON_NOT_FOUND,
    );
    const ended = setUp({ endsAt: NOW });
    expect(await codeOf(ended.service.redeem(redemption('o1')))).toBe(
      ErrorCode.COUPON_EXPIRED,
    );
    expect(off.client.redemptions).toEqual([]);
  });
});
