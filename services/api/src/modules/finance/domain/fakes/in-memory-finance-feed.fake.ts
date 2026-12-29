import type { OrderRefundEvent } from '../order-refund-event.type';
import type { OrderSaleEvent } from '../order-sale-event.type';
import type { FinanceFeed } from '../ports/finance-feed.port';
import type { VisitEarningEvent } from '../visit-earning-event.type';

/** FinanceFeed in memory (unit tests only): `completed` lists the ids marked recorded. */
export class InMemoryFinanceFeed implements FinanceFeed {
  completed: string[] = [];
  sales: OrderSaleEvent[] = [];
  refunds: OrderRefundEvent[] = [];
  visitEarnings: VisitEarningEvent[] = [];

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

  pendingVisitEarnings(): Promise<VisitEarningEvent[]> {
    return Promise.resolve(
      this.visitEarnings.filter((event) => !this.completed.includes(event.id)),
    );
  }

  complete(id: string): Promise<void> {
    this.completed = [...this.completed, id];
    return Promise.resolve();
  }
}
