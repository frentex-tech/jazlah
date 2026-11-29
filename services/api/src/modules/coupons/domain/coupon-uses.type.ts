/** How many orders (not cancelled) used a coupon: in all, and by one customer. */
export type CouponUses = Readonly<{
  total: number;
  byUser: number;
}>;
