import type { OccasionOrderState } from '../occasion-order-state.type';

export const OCCASION_ORDERS = Symbol('OCCASION_ORDERS');

/** A request's order as the occasions module reads it, from the orders, payments and refunds modules' exports. */
export interface OccasionOrders {
  /** The order with its occasion payments and refunds; NOT_FOUND for none. */
  stateOf(orderId: string): Promise<OccasionOrderState>;

  /**
   * As `stateOf`, with the order's row locked for the rest of the transaction. A write that
   * touches both takes the order first, then the request, as the payment capture does.
   */
  lock(orderId: string): Promise<OccasionOrderState>;

  /** The number of each of these orders, by id (the admin queue); an unknown id is left out. */
  numbersOf(orderIds: readonly string[]): Promise<ReadonlyMap<string, string>>;
}
