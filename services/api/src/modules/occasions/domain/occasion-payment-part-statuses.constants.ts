/**
 * Where a payment part is (contract §5.3): `locked` not payable yet, `due`, `pending` (an
 * attempt is initiated), `paid`, `cod` (the balance in cash), `void` (a cash balance of a
 * request cancelled before it was collected), `refunded` (whole).
 */
export const OCCASION_PAYMENT_PART_STATUSES = [
  'locked',
  'due',
  'pending',
  'paid',
  'cod',
  'void',
  'refunded',
] as const;
