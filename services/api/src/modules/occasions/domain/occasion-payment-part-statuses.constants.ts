/**
 * Where a payment part is (contract §5.3): `locked` not payable yet, `due`, `pending` (an
 * attempt is initiated), `paid`, `cod` (the balance in cash), `refunded` (whole).
 */
export const OCCASION_PAYMENT_PART_STATUSES = [
  'locked',
  'due',
  'pending',
  'paid',
  'cod',
  'refunded',
] as const;
