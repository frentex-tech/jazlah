/**
 * The kinds of a request's timeline rows (contract §5.3): status events only, no money.
 * The payment kinds are written when a payment is captured or the balance is chosen in
 * cash, the order's end (cancelled, fulfilled) when the order gets there.
 */
export const OCCASION_TIMELINE_KINDS = [
  'created',
  'quoted',
  'change_requested',
  'accepted',
  'expired',
  'deposit_paid',
  'balance_paid',
  'paid_full',
  'balance_cod',
  'balance_overdue',
  'fulfilled',
  'cancelled',
  'rejected',
] as const;
