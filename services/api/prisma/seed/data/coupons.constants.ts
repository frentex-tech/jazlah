import type { SeedCoupon } from './seed-coupon.type';

/** The demo coupons the apps can type in the cart (CRT-API-3): 10% capped at 50 SAR, and 20 SAR off. */
export const SEED_COUPONS: readonly SeedCoupon[] = [
  {
    code: 'JAZLA10',
    type: 'percent',
    value: 10,
    maxDiscountHalalas: 5_000,
  },
  { code: 'FIX20', type: 'fixed', value: 2_000, maxDiscountHalalas: null },
];
