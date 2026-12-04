import { Injectable } from '@nestjs/common';
import { DbContext } from './db-context';

/** Infrastructure owns the outbox table. Consumers use this API, never its table. */
@Injectable()
export class OutboxStore {
  constructor(private readonly db: DbContext) {}
  pending(topic: string) {
    return this.db.client.outboxEvent.findMany({
      where: { topic, processedAt: null },
      orderBy: { createdAt: 'asc' },
      take: 100,
    });
  }
  find(id: string) {
    return this.db.client.outboxEvent.findUnique({ where: { id } });
  }
  async complete(id: string): Promise<void> {
    await this.db.client.outboxEvent.updateMany({
      where: { id, processedAt: null },
      data: { processedAt: new Date() },
    });
  }
}
