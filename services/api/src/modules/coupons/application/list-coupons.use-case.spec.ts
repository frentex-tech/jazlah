import { Money } from '@common/money/money';
import { testCoupon } from '../domain/fakes/coupon-test-data.fake';
import { buildCouponsUseCases } from './coupons-use-cases.fake';
import type { NewCoupon } from '../domain/new-coupon.type';

const ADMIN = '00000000-0000-4000-8000-0000000000ad';
const USER = '00000000-0000-4000-8000-0000000000c1';
const NEW: NewCoupon = testCoupon({
  usageLimit: 5,
  maxDiscount: Money.of(5_000),
});

describe('ListCouponsUseCase', () => {
  it('pages newest first, by state now and part of the code in any case, with uses', async () => {
    const kit = buildCouponsUseCases();
    const first = await kit.create.execute({ ...NEW, code: 'EID10' }, ADMIN);
    const second = await kit.create.execute({ ...NEW, code: 'EID20' }, ADMIN);
    await kit.create.execute({ ...NEW, code: 'EID30', isActive: false }, ADMIN);
    await kit.create.execute({ ...NEW, code: 'RAMADAN' }, ADMIN);
    kit.coupons.addUse(first.coupon.id, USER, 100);

    const page = await kit.list.execute(
      { status: 'active', q: 'eid' },
      { cursor: null, limit: 1 },
    );
    expect(page.items.map((item) => item.coupon.code)).toEqual(['EID20']);
    expect(page.items[0]).toMatchObject({ status: 'active', usageCount: 0 });

    const next = await kit.list.execute(
      { status: 'active', q: 'eid' },
      { cursor: page.nextCursor, limit: 1 },
    );
    expect(next.items).toMatchObject([
      { coupon: { id: first.coupon.id }, usageCount: 1 },
    ]);
    expect(next.nextCursor).toBeNull();
    expect(second.coupon.id).not.toBe(first.coupon.id);
  });
});
