import type { OrderPointsEvent } from '../order-points-event.type';

export const ORDER_POINTS_FEED = Symbol('ORDER_POINTS_FEED');

/** Orders that reached a points status, durably (the orders outbox, topic `loyalty.order-points`). */
export interface OrderPointsFeed {
  /** The oldest unapplied entries, at most a batch. */
  pending(): Promise<OrderPointsEvent[]>;

  /** Marks an entry applied; call in the transaction that applied it. */
  complete(id: string): Promise<void>;
}
