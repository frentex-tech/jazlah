import type { Money } from '@common/money/money';

/** A refund that succeeded, from the feed. */
export type OrderRefundEvent = Readonly<{
  id: string;
  refundId: string;
  orderId: string;
  /** What the customer got back, VAT included. */
  amount: Money;
  /** The refund's reason, as recorded. */
  reason: string | null;
}>;
