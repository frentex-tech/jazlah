import type { Money } from '@common/money/money';
import type { PaymentAttempt } from './payment-attempt.type';

/** A card payment of an order that went through (`captured`, when the money was taken) or `failed`. */
export type PaymentOrderEvent = Readonly<{
  kind: 'captured' | 'failed';
  at: Date;
  amount: Money;
  method: PaymentAttempt['method'];
}>;
