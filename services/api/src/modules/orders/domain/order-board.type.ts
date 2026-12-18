import type { OrderStatus } from './order-status.type';
import type { OrderSummary } from './order-summary.type';

/** One fulfilment day's orders by status: a column per status, in ORDER_STATUSES order. */
export type OrderBoard = Readonly<{
  date: string;
  columns: readonly Readonly<{
    status: OrderStatus;
    /** Oldest first. */
    orders: readonly OrderSummary[];
  }>[];
}>;
