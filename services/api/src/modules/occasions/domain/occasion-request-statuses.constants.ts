/**
 * A request's own status (contract §3). `needs_quote` waits for an admin price, `quoted`
 * for the customer, `accepted` for the first payment; `deposit_paid` and `scheduled`
 * have an order (#122); `cancelled` and `expired` end it (an expired quote can be quoted
 * again). In this order: the admin counts list them so.
 */
export const OCCASION_REQUEST_STATUSES = [
  'needs_quote',
  'quoted',
  'accepted',
  'deposit_paid',
  'scheduled',
  'fulfilled',
  'cancelled',
  'expired',
] as const;
