/**
 * The end of `visit_cancelled_by_vendor`'s body when the paid fee is refunded (visits.md
 * §7.1, `{refundNote}`); empty when the visit was free.
 */
export const VISIT_REFUND_NOTES = {
  ar: '، وسنعيد لك رسوم الزيارة كاملة',
  en: " We'll refund the visit fee in full.",
} as const satisfies Readonly<Record<'ar' | 'en', string>>;
