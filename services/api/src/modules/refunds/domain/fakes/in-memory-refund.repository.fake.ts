import { Money } from '@common/money/money';
import type { NewRefund } from '../new-refund.type';
import type { RefundRecord } from '../refund-record.type';
import type { RefundRepository } from '../ports/refund.repository.port';

/** RefundRepository in memory (unit tests only); `now` stamps what it creates. */
export class InMemoryRefundRepository implements RefundRepository {
  rows: RefundRecord[] = [];
  now = new Date('2026-12-20T09:00:00.000Z');

  create(refund: NewRefund): Promise<RefundRecord> {
    const row = {
      ...refund,
      id: `00000000-0000-4000-8000-${String(this.rows.length + 1).padStart(12, '0')}`,
      createdAt: this.now,
    };
    this.rows = [...this.rows, row];
    return Promise.resolve(row);
  }

  find(id: string): Promise<RefundRecord | null> {
    return Promise.resolve(this.rows.find((row) => row.id === id) ?? null);
  }

  listOf(orderId: string): Promise<RefundRecord[]> {
    return Promise.resolve(this.rows.filter((row) => row.orderId === orderId));
  }

  pendingCard(limit: number): Promise<RefundRecord[]> {
    return Promise.resolve(
      this.rows
        .filter(
          (row) => row.status === 'pending' && row.destination === 'original',
        )
        .slice(0, limit),
    );
  }

  listStuckCard(overdueBefore: Date, limit: number): Promise<RefundRecord[]> {
    return Promise.resolve(
      this.rows
        .filter(
          (row) =>
            row.destination === 'original' &&
            (row.status === 'failed' ||
              (row.status === 'pending' && row.createdAt < overdueBefore)),
        )
        .slice(0, limit),
    );
  }

  markFailed(id: string): Promise<boolean> {
    const row = this.rows.find(
      (candidate) => candidate.id === id && candidate.status === 'pending',
    );
    if (row === undefined) return Promise.resolve(false);
    this.rows = this.rows.map((candidate) =>
      candidate === row ? { ...row, status: 'failed' } : candidate,
    );
    return Promise.resolve(true);
  }

  markSucceeded(id: string): Promise<boolean> {
    const row = this.rows.find(
      (candidate) => candidate.id === id && candidate.status === 'pending',
    );
    if (row === undefined) return Promise.resolve(false);
    this.rows = this.rows.map((candidate) =>
      candidate === row ? { ...row, status: 'succeeded' } : candidate,
    );
    return Promise.resolve(true);
  }

  sumBetween(from: Date, to: Date): Promise<Money> {
    return Promise.resolve(
      Money.sum(
        this.rows
          .filter(
            (row) =>
              row.status !== 'failed' &&
              row.createdAt >= from &&
              row.createdAt < to,
          )
          .map((row) => row.amount),
      ),
    );
  }

  listBetween(from: Date, to: Date): Promise<RefundRecord[]> {
    return Promise.resolve(
      this.rows.filter(
        (row) =>
          row.status !== 'failed' &&
          row.createdAt >= from &&
          row.createdAt < to,
      ),
    );
  }

  sumSucceededByOrder(
    orderIds: readonly string[],
  ): Promise<Map<string, Money>> {
    const sums = new Map<string, Money>();
    for (const row of this.rows) {
      if (row.status !== 'succeeded' || !orderIds.includes(row.orderId)) {
        continue;
      }
      sums.set(
        row.orderId,
        (sums.get(row.orderId) ?? Money.zero()).add(row.amount),
      );
    }
    return Promise.resolve(sums);
  }
}
