import type { Money } from '@common/money/money';
import type { RefundChoice } from './refund-choice.type';

/**
 * An admin refunding a returned order: `amount` null for everything still refundable;
 * `idempotencyKey` makes a retry with the same body answer the first result.
 */
export type RefundReturnedOrderRequest = Readonly<{
  orderId: string;
  actorId: string;
  reason: string;
  refundTo: RefundChoice;
  amount: Money | null;
  idempotencyKey: string;
}>;
