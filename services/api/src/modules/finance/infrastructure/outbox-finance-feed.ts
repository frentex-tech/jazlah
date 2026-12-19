import { Injectable, Logger } from '@nestjs/common';
import { z } from 'zod';
import { Money } from '@common/money/money';
import { OutboxStore } from '@infra/database/outbox-store';
import type { OrderRefundEvent } from '../domain/order-refund-event.type';
import type { OrderSaleEvent } from '../domain/order-sale-event.type';
import type { FinanceFeed } from '../domain/ports/finance-feed.port';
import { FINANCE_TOPICS } from './finance-topics.constants';

const SALE = z.object({ orderId: z.uuid() });

const REFUND = z.object({
  refundId: z.uuid(),
  orderId: z.uuid(),
  amountHalalas: z.string().regex(/^\d+$/),
  reason: z.string().nullable(),
});

/** `FinanceFeed` on the outbox (FINANCE_TOPICS). A malformed entry is logged and completed, never retried forever. */
@Injectable()
export class OutboxFinanceFeed implements FinanceFeed {
  private readonly logger = new Logger(OutboxFinanceFeed.name);

  constructor(private readonly outbox: OutboxStore) {}

  async pendingSales(): Promise<OrderSaleEvent[]> {
    const events: OrderSaleEvent[] = [];
    for (const row of await this.outbox.pending(FINANCE_TOPICS.orderSales)) {
      const parsed = SALE.safeParse(row.payload);
      if (parsed.success) events.push({ id: row.id, ...parsed.data });
      else await this.drop(row.id);
    }
    return events;
  }

  async pendingRefunds(): Promise<OrderRefundEvent[]> {
    const events: OrderRefundEvent[] = [];
    for (const row of await this.outbox.pending(FINANCE_TOPICS.orderRefunds)) {
      const parsed = REFUND.safeParse(row.payload);
      if (parsed.success) {
        events.push({
          id: row.id,
          refundId: parsed.data.refundId,
          orderId: parsed.data.orderId,
          amount: Money.of(Number(parsed.data.amountHalalas)),
          reason: parsed.data.reason,
        });
      } else {
        await this.drop(row.id);
      }
    }
    return events;
  }

  complete(id: string): Promise<void> {
    return this.outbox.complete(id);
  }

  private async drop(id: string): Promise<void> {
    this.logger.error({ outboxId: id }, 'Malformed finance entry');
    await this.outbox.complete(id);
  }
}
