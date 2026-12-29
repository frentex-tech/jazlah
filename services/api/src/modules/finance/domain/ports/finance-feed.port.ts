import type { OrderRefundEvent } from '../order-refund-event.type';
import type { OrderSaleEvent } from '../order-sale-event.type';
import type { VisitEarningEvent } from '../visit-earning-event.type';

export const FINANCE_FEED = Symbol('FINANCE_FEED');

/**
 * What other modules recorded for finance, durably (the outbox: orders delivered or
 * collected, refunds that succeeded, visit fees and animal deposits earned).
 */
export interface FinanceFeed {
  /** The oldest unrecorded sales, at most a batch. */
  pendingSales(): Promise<OrderSaleEvent[]>;

  /** The oldest unrecorded refunds, at most a batch. */
  pendingRefunds(): Promise<OrderRefundEvent[]>;

  /** The oldest unrecorded visit fees, credited visit fees and animal deposits, at most a batch. */
  pendingVisitEarnings(): Promise<VisitEarningEvent[]>;

  /** Marks an entry recorded; call in the transaction that recorded it. */
  complete(id: string): Promise<void>;
}
