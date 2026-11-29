/** The audit actions of the coupons module (AuditLogWriter): every admin change to a coupon. */
export const COUPON_AUDIT = {
  created: { action: 'coupons.coupon.created', entity: 'coupon' },
  updated: { action: 'coupons.coupon.updated', entity: 'coupon' },
} as const;
