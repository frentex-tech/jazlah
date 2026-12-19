/** A vendor's balance: `ready` (positive, the vendor active), `on_hold` (the vendor suspended) or `nothing_due` (zero or less). */
export const VENDOR_BALANCE_STATUSES = [
  'ready',
  'on_hold',
  'nothing_due',
] as const;
