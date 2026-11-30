import type { StoryOrder } from '../story-order.type';

/** Injection token of the StoryOrders port. */
export const STORY_ORDERS = Symbol('STORY_ORDERS');

/** The orders a story is posted for (the orders module). */
export interface StoryOrders {
  /** The customer's own order; NOT_FOUND for none or another customer's. */
  findOfCustomer(userId: string, orderId: string): Promise<StoryOrder>;
}
