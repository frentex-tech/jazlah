import type { CouponChanges } from './coupon-changes.type';
import type { NewCoupon } from './new-coupon.type';

/** The coupon with the changes given; a field left undefined keeps its value (null is a value). */
export function withCouponChanges(
  coupon: NewCoupon,
  changes: CouponChanges,
): NewCoupon {
  const keep = <K extends keyof NewCoupon>(key: K): NewCoupon[K] => {
    const value = changes[key];
    return value === undefined ? coupon[key] : value;
  };
  return {
    code: keep('code'),
    type: keep('type'),
    value: keep('value'),
    maxDiscount: keep('maxDiscount'),
    minOrder: keep('minOrder'),
    vendorIds: keep('vendorIds'),
    categoryIds: keep('categoryIds'),
    startsAt: keep('startsAt'),
    endsAt: keep('endsAt'),
    usageLimit: keep('usageLimit'),
    perUserLimit: keep('perUserLimit'),
    isActive: keep('isActive'),
  };
}
