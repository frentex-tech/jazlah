import type { Money } from '@common/money/money';
import type { RefundDestination } from './refund-destination.type';

/** A refund of an order (table `order_refunds`). */
export type RefundRecord = Readonly<{
  id: string;
  orderId: string;
  userId: string;
  amount: Money;
  destination: RefundDestination;
  /** A wallet refund is `succeeded` at once; a card refund `pending` until the provider confirms it. */
  status: 'pending' | 'succeeded' | 'failed';
  /** The captured payment a card refund goes back to; null for a wallet refund. */
  paymentId: string | null;
  reason: string;
  /** The admin who made it; null for the customer or the system. */
  actorId: string | null;
  createdAt: Date;
}>;
