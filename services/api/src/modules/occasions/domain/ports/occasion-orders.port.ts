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

  /** The status a cancelled order was cancelled from; null while it isn't cancelled. NOT_FOUND for none. */
  cancelledFrom(orderId: string): Promise<string | null>;

  /**
   * Why a cancelled or returned order ended: its cancel reason, else the note of its last
   * move; null without one, or while it hasn't ended so. NOT_FOUND for none.
   */
  closeReasonOf(orderId: string): Promise<string | null>;

  /** The orders whose number ends with the typed text (Latin digits; the whole number too), any case (the admin queue's search). */
  numbered(text: string): Promise<readonly string[]>;

  /** The number of each of these orders, by id (the admin queue); an unknown id is left out. */
  numbersOf(orderIds: readonly string[]): Promise<ReadonlyMap<string, string>>;
}
