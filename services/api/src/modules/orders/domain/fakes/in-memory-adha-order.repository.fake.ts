import type { AdhaOrderFilter } from '../adha-order-filter.type';
import type { AdhaSlotLineSum } from '../adha-slot-line-sum.type';
import type { Order } from '../order.type';
import type { AdhaOrderRepository } from '../ports/adha-order.repository.port';

/** `AdhaOrderRepository` in memory, for unit tests: reads `orders` as the SQL does. */
export class InMemoryAdhaOrderRepository implements AdhaOrderRepository {
  readonly orders: Order[] = [];

  sumLines(filter: AdhaOrderFilter, now: Date): Promise<AdhaSlotLineSum[]> {
    const sums = new Map<string, AdhaSlotLineSum>();
    for (const order of this.holding(filter, now)) {
      for (const item of order.items) {
        const key = `${order.adhaSlotId} ${order.vendorId} ${item.productId}`;
        const sum = sums.get(key);
        sums.set(key, {
          slotId: order.adhaSlotId ?? '',
          vendorId: order.vendorId,
          productId: item.productId,
          carcasses: (sum?.carcasses ?? 0) + item.quantity,
        });
      }
    }
    return Promise.resolve([...sums.values()]);
  }

  list(filter: AdhaOrderFilter, now: Date): Promise<Order[]> {
    return Promise.resolve(this.holding(filter, now));
  }

  releaseCancelled(slotIds: readonly string[]): Promise<number> {
    let count = 0;
    this.orders.forEach((order, i) => {
      if (
        order.status === 'cancelled' &&
        order.adhaSlotId !== null &&
        slotIds.includes(order.adhaSlotId)
      ) {
        this.orders[i] = { ...order, adhaSlotId: null };
        count += 1;
      }
    });
    return Promise.resolve(count);
  }

  private holding(filter: AdhaOrderFilter, now: Date): Order[] {
    return this.orders.filter(
      (order) =>
        order.adhaSlotId !== null &&
        filter.slotIds.includes(order.adhaSlotId) &&
        (filter.vendorId === undefined || order.vendorId === filter.vendorId) &&
        order.status !== 'cancelled' &&
        !(
          order.status === 'pending_payment' &&
          order.expiresAt !== null &&
          order.expiresAt < now
        ),
    );
  }
}
