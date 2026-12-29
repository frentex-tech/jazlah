/**
 * What a vendor ledger entry records: `sale` (a delivered or collected order, or a visit earning without an order: its sales
 * and Jazlah's commission), `refund` (a refund after delivery: the sales and commission it
 * takes back), `payout` (a transfer to the vendor) and `adjustment` (an admin correction).
 */
export const LEDGER_ENTRY_KINDS = [
  'sale',
  'refund',
  'payout',
  'adjustment',
] as const;
