import type { PointsOrderReference } from '../points-order-reference.type';
import type { PointsOrderReferences } from '../ports/points-order-references.port';

/** Orders by id, in memory (unit tests only). */
export class FixedPointsOrderReferences implements PointsOrderReferences {
  constructor(
    private readonly orders: Readonly<
      Record<string, PointsOrderReference>
    > = {},
  ) {}

  find(
    orderIds: readonly string[],
  ): Promise<ReadonlyMap<string, PointsOrderReference>> {
    const found = new Map<string, PointsOrderReference>();
    for (const id of orderIds) {
      const order = this.orders[id];
      if (order !== undefined) found.set(id, order);
    }
    return Promise.resolve(found);
  }
}
