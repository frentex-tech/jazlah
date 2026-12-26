/** Why a seller application is rejected (`rejectionReasonCode`, contract §3.5). */
export const SELLER_REJECTION_REASONS = [
  'incomplete_info',
  'invalid_registration',
  'not_feed_business',
  'other',
] as const;
