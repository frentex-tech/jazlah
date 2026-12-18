import type { Money } from '@common/money/money';
import type { RefundChoice } from './refund-choice.type';

/**
 * Cancelling an order with a refund. `note` is kept on the order and in its history;
 * `amount` (admins only) is what to refund, null for everything still refundable;
 * `idempotencyKey` (customers) makes a retry answer the first result.
 */
export type CancelOrderRequest = Readonly<{
  orderId: string;
  actor:
    | Readonly<{ type: 'customer'; id: string }>
    | Readonly<{ type: 'admin'; id: string }>;
  note: string;
  refundTo: RefundChoice;
  amount: Money | null;
  idempotencyKey: string | null;
}>;
