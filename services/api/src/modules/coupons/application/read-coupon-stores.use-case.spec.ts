import { testCoupon } from '../domain/fakes/coupon-test-data.fake';
import { buildCouponsUseCases } from './coupons-use-cases.fake';
import { ReadCouponStoresUseCase } from './read-coupon-stores.use-case';

const ADMIN = '00000000-0000-4000-8000-0000000000ad';

describe('ReadCouponStoresUseCase', () => {
  it('answers the stores a coupon is limited to, empty for every store', async () => {
    const kit = buildCouponsUseCases();
    const read = new ReadCouponStoresUseCase(kit.coupons);
    await kit.create.execute(testCoupon({ code: 'ALL' }), ADMIN);
    await kit.create.execute(
      testCoupon({ code: 'MINE', vendorIds: ['vendor-1'] }),
      ADMIN,
    );

    expect(await read.execute('ALL')).toEqual([]);
    expect(await read.execute('MINE')).toEqual(['vendor-1']);
  });

  it('answers null for an unknown code', async () => {
    const kit = buildCouponsUseCases();

    expect(
      await new ReadCouponStoresUseCase(kit.coupons).execute('NONE'),
    ).toBeNull();
  });
});
