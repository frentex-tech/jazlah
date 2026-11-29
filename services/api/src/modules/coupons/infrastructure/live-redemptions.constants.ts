/**
 * The `coupon_redemptions` filter of a use that still counts: its order is not
 * cancelled (contract: a released order gives its coupon use back). ASSUMPTION: no
 * order is unpaid in Sprint 3 (cash on delivery only, no `expires_at` column); when
 * online payment adds it, an unpaid order past `expires_at` is excluded here too.
 */
export const LIVE_REDEMPTIONS = {
  order: { status: { not: 'cancelled' } },
} as const;
