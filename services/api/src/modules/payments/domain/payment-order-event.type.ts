import type { Money } from '@common/money/money';
import type { PaymentAttempt } from './payment-attempt.type';

/**
 * A card payment of an order that went through (`captured`, when the money was taken),
 * `failed`, or was given back to the card by the API itself (`refunded`: the late-capture
 * auto refund, which has no `order_refunds` row). Order refunds' ledger entries are left
 * out: they show from `order_refunds`.
 */
export type PaymentOrderEvent = Readonly<{
  kind: 'captured' | 'failed' | 'refunded';
  at: Date;
  amount: Money;
  method: PaymentAttempt['method'];
}>;
