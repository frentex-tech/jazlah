import { Inject, Injectable, Logger } from '@nestjs/common';
import { z } from 'zod';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { DbContext } from '@infra/database/db-context';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import { OutboxStore } from '@infra/database/outbox-store';
import { OutboxWriter } from '@infra/database/outbox-writer';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { FeatureFlagsService } from '@modules/settings';
import { RATING_REQUESTS } from './rating-requests.constants';

const REQUEST = z.object({ userId: z.uuid(), orderId: z.uuid() });

/**
 * Asks for a rating 2 hours after an order is delivered or collected (FR-RAT-01): each
 * `ratings.rating-request` entry at least that old becomes a `rating_request`
 * notification, in the transaction that completes the entry (keyed by the entry, so a
 * rerun sends nothing twice). Completed without a notification: an order already rated,
 * a malformed entry (logged), and every entry while the `ratings` flag is off, so turning
 * it on never sends old requests.
 */
@Injectable()
export class RatingRequestsService {
  private readonly logger = new Logger(RatingRequestsService.name);

  constructor(
    private readonly db: DbContext,
    private readonly outbox: OutboxStore,
    private readonly writer: OutboxWriter,
    private readonly transactions: TransactionRunner,
    private readonly flags: FeatureFlagsService,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async sendDue(): Promise<void> {
    const enabled = await this.flags.isEnabled('ratings');
    const dueBefore = this.clock.now().getTime() - RATING_REQUESTS.delayMs;
    for (const row of await this.outbox.pending(RATING_REQUESTS.topic)) {
      // Oldest first: the rest are newer still.
      if (row.createdAt.getTime() > dueBefore) return;
      const parsed = REQUEST.safeParse(row.payload);
      if (!parsed.success) {
        this.logger.error({ outboxId: row.id }, 'Malformed rating request');
      }
      await this.transactions.run(async () => {
        if (
          enabled &&
          parsed.success &&
          !(await this.rated(parsed.data.orderId))
        ) {
          await this.writer.write(
            `rating-request:${row.id}`,
            'notifications.transactional',
            { ...parsed.data, kind: 'rating_request' },
          );
        }
        await this.outbox.complete(row.id);
      });
    }
  }

  private async rated(orderId: string): Promise<boolean> {
    const rating = await this.db.client.rating
      .findUnique({ where: { orderId }, select: { id: true } })
      .catch(mapPrismaError);
    return rating !== null;
  }
}
