import type { PointsOrderReference } from '../points-order-reference.type';

export const POINTS_ORDER_REFERENCES = Symbol('POINTS_ORDER_REFERENCES');

/** The number and total of the orders entries are about (the orders module). */
export interface PointsOrderReferences {
  /** By order id; an unknown id is left out. */
  find(
    orderIds: readonly string[],
  ): Promise<ReadonlyMap<string, PointsOrderReference>>;
}
