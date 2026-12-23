import type { Money } from '@common/money/money';
import type { OCCASION_PAYMENT_METHODS } from './occasion-payment-methods.constants';

/** What a request's order says of its money (`occasionPaymentState`); #121 has no order, so the values of no payment. */
export type OccasionPaymentState = Readonly<{
  /** Refunded of each payment part. */
  partRefunded: Money;
  /** How each part was paid. */
  partMethod: (typeof OCCASION_PAYMENT_METHODS)[number] | null;
  partPaidAt: Date | null;
  partOpensAt: Date | null;
  balanceOpensAt: Date | null;
  balanceDueAt: Date | null;
  balanceMethod: 'online' | 'cod' | null;
  /** The order's refund rows: none without an order (#122 gives them a type). */
  refunds: [];
  orderNumber: string | null;
  balanceOverdue: boolean;
}>;
