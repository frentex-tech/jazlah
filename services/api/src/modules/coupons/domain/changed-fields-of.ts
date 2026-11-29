import type { CouponChanges } from './coupon-changes.type';

/** The names of the fields a change sets, sorted, for the audit entry. */
export function changedFieldsOf(changes: CouponChanges): string[] {
  return (Object.keys(changes) as (keyof CouponChanges)[])
    .filter((key) => changes[key] !== undefined)
    .sort();
}
