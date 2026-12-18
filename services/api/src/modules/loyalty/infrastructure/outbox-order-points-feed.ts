import { Injectable, Logger } from '@nestjs/common';
import { z } from 'zod';
import { OutboxStore } from '@infra/database/outbox-store';
import type { OrderPointsEvent } from '../domain/order-points-event.type';
import type { OrderPointsFeed } from '../domain/ports/order-points-feed.port';
import { ORDER_POINTS_TOPIC } from './order-points-topic.constants';

const PAYLOAD = z.object({
  userId: z.uuid(),
  orderId: z.uuid(),
  status: z.enum(['delivered', 'collected', 'cancelled', 'returned']),
  baseHalalas: z.string().regex(/^\d+$/),
});

/** `OrderPointsFeed` on the outbox (topic ORDER_POINTS_TOPIC, written by orders with the status). A malformed entry is logged and completed, never retried forever. */
@Injectable()
export class OutboxOrderPointsFeed implements OrderPointsFeed {
  private readonly logger = new Logger(OutboxOrderPointsFeed.name);

  constructor(private readonly outbox: OutboxStore) {}

  async pending(): Promise<OrderPointsEvent[]> {
    const events: OrderPointsEvent[] = [];
    for (const row of await this.outbox.pending(ORDER_POINTS_TOPIC)) {
      const parsed = PAYLOAD.safeParse(row.payload);
      if (!parsed.success) {
        this.logger.error({ outboxId: row.id }, 'Malformed order points entry');
        await this.outbox.complete(row.id);
        continue;
      }
      events.push({
        id: row.id,
        ...parsed.data,
        baseHalalas: Number(parsed.data.baseHalalas),
      });
    }
    return events;
  }

  complete(id: string): Promise<void> {
    return this.outbox.complete(id);
  }
}
