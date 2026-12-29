/**
 * What caused a ledger entry, its `reference_type`; with `reference_id` it is unique,
 * so each cause is recorded once: an order's sale (the order id), a refund (the refund
 * id), a payout (the payout id), an adjustment (its key), a visit fee earned (the
 * booking id), a visit fee credited on a reserved animal (the animal id), an animal
 * deposit earned (the animal id). Visit earnings are sales with no order.
 */
export const FINANCE_REFERENCE_TYPES = {
  orderSale: 'order-sale',
  orderRefund: 'order-refund',
  payout: 'payout',
  adjustment: 'adjustment',
  visitFee: 'visit-fee',
  visitFeeCredit: 'visit-fee-credit',
  animalDeposit: 'animal-deposit',
} as const;
