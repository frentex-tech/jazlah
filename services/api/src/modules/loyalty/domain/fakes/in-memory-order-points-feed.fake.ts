import type { OrderPointsEvent } from '../order-points-event.type';
import type { OrderPointsFeed } from '../ports/order-points-feed.port';

/** OrderPointsFeed in memory (unit tests only): `completed` lists the ids marked applied. */
export class InMemoryOrderPointsFeed implements OrderPointsFeed {
  completed: string[] = [];

  constructor(public events: OrderPointsEvent[] = []) {}

  pending(): Promise<OrderPointsEvent[]> {
    return Promise.resolve(
      this.events.filter((event) => !this.completed.includes(event.id)),
    );
  }

  complete(id: string): Promise<void> {
    this.completed.push(id);
    return Promise.resolve();
  }
}
