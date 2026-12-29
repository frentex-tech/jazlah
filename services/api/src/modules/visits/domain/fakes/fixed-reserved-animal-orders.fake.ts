import type { ReservedAnimalOrder } from '../reserved-animal-order.type';
import type { ReservedAnimalOrders } from '../ports/reserved-animal-orders.port';

/** ReservedAnimalOrders over fixed orders (unit tests only). */
export class FixedReservedAnimalOrders implements ReservedAnimalOrders {
  readonly orders: ReservedAnimalOrder[] = [];

  ordersOf(
    ids: readonly string[],
  ): Promise<ReadonlyMap<string, ReservedAnimalOrder>> {
    return Promise.resolve(
      new Map(
        this.orders.filter((o) => ids.includes(o.id)).map((o) => [o.id, o]),
      ),
    );
  }
}
