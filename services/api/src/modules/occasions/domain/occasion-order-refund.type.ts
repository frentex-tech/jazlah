import type { Money } from '@common/money/money';

/** A refund of a request's order (refunds module, `order_refunds`), or a late capture's own (payments module, `refunds`). */
export type OccasionOrderRefund = Readonly<{
  id: string;
  amount: Money;
  /** `original`: back to the card; `wallet`: to the Jazlah wallet. */
  destination: 'original' | 'wallet';
  status: 'pending' | 'succeeded' | 'failed';
  /** The captured payment a card refund goes back to; null for a wallet refund. */
  paymentId: string | null;
  createdAt: Date;
}>;
