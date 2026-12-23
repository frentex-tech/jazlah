/**
 * The kinds of a request's timeline rows (contract §5.3): status events only, no money.
 * #121 writes created, quoted, change_requested, accepted, expired, cancelled and
 * rejected; the payment kinds come with #122.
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
