/**
 * What caused a ledger entry, its `reference_type`; with `reference_id` it is unique,
 * so each cause is recorded once: an order's sale (the order id), a refund (the refund
 * id), a payout (the payout id), an adjustment (its key).
 */
export const FINANCE_REFERENCE_TYPES = {
  orderSale: 'order-sale',
  orderRefund: 'order-refund',
  payout: 'payout',
  adjustment: 'adjustment',
} as const;
