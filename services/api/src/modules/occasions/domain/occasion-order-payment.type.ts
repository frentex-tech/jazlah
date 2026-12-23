import type { Money } from '@common/money/money';

/** A payment of a request's order, as the occasions module reads it (payments module, `payments.occasion_part`). */
export type OccasionOrderPayment = Readonly<{
  id: string;
  part: 'deposit' | 'balance' | 'full';
  status: 'initiated' | 'captured' | 'failed' | 'cancelled' | 'refunded';
  method: 'mada' | 'card';
  amount: Money;
  createdAt: Date;
}>;
