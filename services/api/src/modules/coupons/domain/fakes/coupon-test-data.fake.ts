import type { Coupon } from '../coupon.type';

/** A coupon of the unit tests: 10%, every store and line, no limits, from Nov 1 to Dec 31 2026. */
export function testCoupon(overrides: Partial<Coupon> = {}): Coupon {
  return {
    id: '00000000-0000-4000-8000-0000000000a1',
    code: 'JAZLA10',
    type: 'percent',
    value: 10,
    maxDiscount: null,
    minOrder: null,
    vendorIds: [],
    categoryIds: [],
    startsAt: new Date('2026-11-01T00:00:00.000Z'),
    endsAt: new Date('2026-12-31T00:00:00.000Z'),
    usageLimit: null,
    perUserLimit: null,
    isActive: true,
    createdAt: new Date('2026-10-01T00:00:00.000Z'),
    updatedAt: new Date('2026-10-01T00:00:00.000Z'),
    ...overrides,
  };
}
