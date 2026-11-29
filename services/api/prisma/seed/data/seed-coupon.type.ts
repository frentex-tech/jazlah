/** A demo coupon of the seed: always on, no store or category scope, no limits. */
export type SeedCoupon = Readonly<{
  code: string;
  type: 'percent' | 'fixed';
  /** percent: 1 to 100; fixed: halalas. */
  value: number;
  /** Null: no cap. */
  maxDiscountHalalas: number | null;
}>;
