import type { Money } from '@common/money/money';
import type { REFUND_DESTINATIONS } from './refund-destinations.constants';
import type { REFUND_STATUSES } from './refund-statuses.constants';

/** A refund of an order, as the order's readers show it (kept by the refunds module). */
export type OrderRefund = Readonly<{
  id: string;
  amount: Money;
  destination: (typeof REFUND_DESTINATIONS)[number];
  status: (typeof REFUND_STATUSES)[number];
  reason: string;
  createdAt: Date;
  /** The admin who made it; null for the customer or the system. */
  actorId: string | null;
  /** The captured payment a card refund goes back to; null (or absent) for a wallet refund. */
  paymentId?: string | null;
  /** A card refund still waiting for the provider more than a day after it was made. */
  overdue: boolean;
}>;
