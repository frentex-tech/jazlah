import type { Money } from '@common/money/money';

/** A payment of a request's order, as the occasions module reads it (payments module, `payments.occasion_part`). */
export type OccasionOrderPayment = Readonly<{
  id: string;
  part: 'deposit' | 'balance' | 'full';
  status: 'initiated' | 'captured' | 'failed' | 'cancelled' | 'refunded';
  method: 'mada' | 'card';
  amount: Money;
  createdAt: Date;
  /**
   * Captured late (on a cancelled order, or once the order was covered) and refunded whole
   * by the provider, or being refunded (contract §6.1): it counts as nothing paid.
   */
  late: boolean;
}>;
