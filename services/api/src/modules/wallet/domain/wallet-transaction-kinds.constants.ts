/** Why the balance moved: an admin credit or debit, paying an order, money given back after a failed or cancelled payment, a refund, or paying a charity contribution. */
export const WALLET_TRANSACTION_KINDS = [
  'admin_credit',
  'admin_debit',
  'order_payment',
  'payment_restored',
  'order_refund',
  'charity_payment',
  'visit_payment',
  'visit_refund',
] as const;
