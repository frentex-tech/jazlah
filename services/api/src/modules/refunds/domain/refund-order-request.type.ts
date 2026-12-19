import type { Money } from '@common/money/money';
import type { RefundChoice } from './refund-choice.type';

/**
 * One refund of an order to one destination (`RefundOrderUseCase`). `idempotencyKey`
 * makes it happen once: a repeat answers the first result. `actorId` is the admin; null
 * for the customer or the system.
 */
export type RefundOrderRequest = Readonly<{
  orderId: string;
  amount: Money;
  destination: RefundChoice;
  reason: string;
  actorId: string | null;
  idempotencyKey: string;
}>;
