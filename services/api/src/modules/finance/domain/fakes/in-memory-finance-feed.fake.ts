import type { OrderRefundEvent } from '../order-refund-event.type';
import type { OrderSaleEvent } from '../order-sale-event.type';
import type { FinanceFeed } from '../ports/finance-feed.port';

/** FinanceFeed in memory (unit tests only): `completed` lists the ids marked recorded. */
export class InMemoryFinanceFeed implements FinanceFeed {
  completed: string[] = [];
  sales: OrderSaleEvent[] = [];
  refunds: OrderRefundEvent[] = [];

  pendingSales(): Promise<OrderSaleEvent[]> {
    return Promise.resolve(
      this.sales.filter((event) => !this.completed.includes(event.id)),
    );
  }

  pendingRefunds(): Promise<OrderRefundEvent[]> {
    return Promise.resolve(
      this.refunds.filter((event) => !this.completed.includes(event.id)),
    );
  }

  complete(id: string): Promise<void> {
    this.completed = [...this.completed, id];
    return Promise.resolve();
  }
}
