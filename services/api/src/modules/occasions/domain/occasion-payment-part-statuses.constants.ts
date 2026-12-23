/**
 * Where a payment part is (contract §5.3): `locked` not payable yet, `due`, `pending` (an
 * attempt is initiated), `paid`, `cod` (the balance in cash), `refunded` (whole). #121
 * shows only `locked` and `due`; the rest come with the payments of #122.
 */
export const OCCASION_PAYMENT_PART_STATUSES = [
  'locked',
  'due',
  'pending',
  'paid',
  'cod',
  'refunded',
] as const;
