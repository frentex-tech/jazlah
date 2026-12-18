/** Why the points balance moved: earned on a delivered order, a bonus action, redeemed at checkout, expired, reversed after a cancel or refund, or an admin adjustment. */
export const POINTS_TRANSACTION_TYPES = [
  'earn',
  'bonus',
  'redeem',
  'expire',
  'reversal',
  'admin_credit',
  'admin_debit',
] as const;
