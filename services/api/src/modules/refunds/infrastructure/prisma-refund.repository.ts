import { Injectable } from '@nestjs/common';
import { Money } from '@common/money/money';
import { DbContext } from '@infra/database/db-context';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import type { NewRefund } from '../domain/new-refund.type';
import type { RefundRecord } from '../domain/refund-record.type';
import type { RefundRepository } from '../domain/ports/refund.repository.port';
import { toRefundRecord } from './refund.mapper';

/** `RefundRepository` on `order_refunds`; check constraints back up a positive amount and a card refund's payment. */
@Injectable()
export class PrismaRefundRepository implements RefundRepository {
  constructor(private readonly db: DbContext) {}

  async create(refund: NewRefund): Promise<RefundRecord> {
    const row = await this.query(() =>
      this.db.client.orderRefund.create({
        data: {
          orderId: refund.orderId,
          userId: refund.userId,
          amountHalalas: BigInt(refund.amount.halalas),
          destination: refund.destination,
          status: refund.status,
          paymentId: refund.paymentId,
          reason: refund.reason,
          actorId: refund.actorId,
        },
      }),
    );
    return toRefundRecord(row);
  }

  async find(id: string): Promise<RefundRecord | null> {
    const row = await this.query(() =>
      this.db.client.orderRefund.findUnique({ where: { id } }),
    );
    return row === null ? null : toRefundRecord(row);
  }

  async listOf(orderId: string): Promise<RefundRecord[]> {
    const rows = await this.query(() =>
      this.db.client.orderRefund.findMany({
        where: { orderId },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      }),
    );
    return rows.map(toRefundRecord);
  }

  async pendingCard(limit: number): Promise<RefundRecord[]> {
    const rows = await this.query(() =>
      this.db.client.orderRefund.findMany({
        where: { status: 'pending', destination: 'original' },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        take: limit,
      }),
    );
    return rows.map(toRefundRecord);
  }

  async markSucceeded(id: string): Promise<boolean> {
    const updated = await this.query(() =>
      this.db.client.orderRefund.updateMany({
        where: { id, status: 'pending' },
        data: { status: 'succeeded' },
      }),
    );
    return updated.count === 1;
  }

  async sumBetween(from: Date, to: Date): Promise<Money> {
    const sum = await this.query(() =>
      this.db.client.orderRefund.aggregate({
        where: { status: { not: 'failed' }, createdAt: { gte: from, lt: to } },
        _sum: { amountHalalas: true },
      }),
    );
    return Money.of(Number(sum._sum.amountHalalas ?? 0n));
  }

  private async query<T>(run: () => Promise<T>): Promise<T> {
    try {
      return await run();
    } catch (error) {
      mapPrismaError(error);
    }
  }
}
