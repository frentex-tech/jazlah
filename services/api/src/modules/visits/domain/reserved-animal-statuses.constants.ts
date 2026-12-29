/**
 * The animal machine (animals.md §2.1), as the `reserved_animal_status` enum. `reserved`
 * waits for the deposit, `deposit_paid` for a schedule or an occasion link; `slaughtered`
 * and `cancelled` are final.
 */
export const RESERVED_ANIMAL_STATUSES = [
  'reserved',
  'deposit_paid',
  'scheduled',
  'linked_occasion',
  'slaughtered',
  'cancelled',
] as const;
