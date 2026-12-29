/** Why the balance moved: an admin credit or debit, paying an order, money given back after a failed or cancelled payment, a refund, paying a charity contribution, or a visit fee or reserved-animal deposit and their refunds. */
export const WALLET_TRANSACTION_KINDS = [
  'admin_credit',
  'admin_debit',
  'order_payment',
  'payment_restored',
  'order_refund',
  'charity_payment',
  'visit_payment',
  'visit_refund',
  'animal_deposit_payment',
  'animal_deposit_refund',
] as const;
