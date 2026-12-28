import { Injectable, Logger } from '@nestjs/common';
import { z } from 'zod';
import { OutboxStore } from '@infra/database/outbox-store';
import { OutboxWriter } from '@infra/database/outbox-writer';
import type { VisitRefundRequests } from '../domain/ports/visit-refund-requests.port';

const TOPIC = 'payments.visit-refund';
const MESSAGE = z.object({ paymentId: z.uuid(), bookingId: z.uuid() });

/** `VisitRefundRequests` on the outbox (topic `payments.visit-refund`, one per payment). A malformed entry is logged and completed. */
@Injectable()
export class OutboxVisitRefundRequests implements VisitRefundRequests {
  private readonly logger = new Logger(OutboxVisitRefundRequests.name);

  constructor(
    private readonly writer: OutboxWriter,
    private readonly store: OutboxStore,
  ) {}

  request(paymentId: string, bookingId: string): Promise<void> {
    return this.writer.write(`visit-refund:${paymentId}`, TOPIC, {
      paymentId,
      bookingId,
    });
  }

  async pending(): Promise<
    readonly Readonly<{ id: string; paymentId: string; bookingId: string }>[]
  > {
    const messages = [];
    for (const row of await this.store.pending(TOPIC)) {
      const parsed = MESSAGE.safeParse(row.payload);
      if (parsed.success) {
        messages.push({ id: row.id, ...parsed.data });
        continue;
      }
      this.logger.error({ outboxId: row.id }, 'Malformed visit refund request');
      await this.store.complete(row.id);
    }
    return messages;
  }

  complete(id: string): Promise<void> {
    return this.store.complete(id);
  }
}
