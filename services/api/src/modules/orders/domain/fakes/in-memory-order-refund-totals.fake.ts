import type { OrderRefundTotals } from '../ports/order-refund-totals.port';

/** OrderRefundTotals in memory (unit tests only): `refunded` holds halalas per order id. */
export class InMemoryOrderRefundTotals implements OrderRefundTotals {
  refunded = new Map<string, number>();
  asked: (readonly string[])[] = [];

  refundedOf(
    orderIds: readonly string[],
  ): Promise<ReadonlyMap<string, number>> {
    this.asked.push(orderIds);
    return Promise.resolve(
      new Map(
        orderIds.flatMap((id) => {
          const halalas = this.refunded.get(id);
          return halalas === undefined ? [] : [[id, halalas] as const];
        }),
      ),
    );
  }
}
