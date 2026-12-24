import type { OccasionOrderPayment } from './occasion-order-payment.type';
import type { OccasionOrderRefund } from './occasion-order-refund.type';

/** What a request's order holds, read from the orders, payments and refunds modules (`OccasionOrders.stateOf`). */
export type OccasionOrderState = Readonly<{
  id: string;
  number: string;
  /** The order's status (`OrderStatus` of the orders module). */
  status: string;
  /** Its payments with an occasion part, newest first. */
  payments: readonly OccasionOrderPayment[];
  /** Oldest first. */
  refunds: readonly OccasionOrderRefund[];
}>;
