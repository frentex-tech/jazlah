import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import type { FeedRejectionReason } from '../feed-rejection-reason.type';
import type { FeedSellerApplicationFilter } from '../feed-seller-application-filter.type';
import type { FeedSellerApplicationRecord } from '../feed-seller-application-record.type';
import type { FeedSellerApplicationStatus } from '../feed-seller-application-status.type';
import type { FeedSellerApplicationDesk } from '../ports/feed-seller-application-desk.port';

/**
 * FeedSellerApplicationDesk in memory (unit tests only): `list` keeps the given order
 * and filters by `status` only (the order and `q` are the e2e suite's); `locks`,
 * `qUserIds` and `sellers` (who approve marked) record the calls.
 */
export class InMemoryFeedSellerApplicationDesk implements FeedSellerApplicationDesk {
  readonly rows = new Map<string, FeedSellerApplicationRecord>();
  readonly locks: string[] = [];
  readonly qUserIds: (readonly string[])[] = [];
  readonly sellers = new Set<string>();

  constructor(records: readonly FeedSellerApplicationRecord[] = []) {
    for (const record of records) this.rows.set(record.id, record);
  }

  list(
    filter: FeedSellerApplicationFilter,
    qUserIds: readonly string[],
    page: PageRequest,
  ): Promise<Page<FeedSellerApplicationRecord>> {
    this.qUserIds.push(qUserIds);
    const items = [...this.rows.values()].filter(
      (row) => filter.status === undefined || row.status === filter.status,
    );
    return Promise.resolve({
      items: items.slice(0, page.limit),
      nextCursor: null,
    });
  }

  find(id: string): Promise<FeedSellerApplicationRecord | null> {
    return Promise.resolve(this.rows.get(id) ?? null);
  }

  counts(): Promise<Record<FeedSellerApplicationStatus, number>> {
    const counts = { pending: 0, approved: 0, rejected: 0 };
    for (const row of this.rows.values()) counts[row.status] += 1;
    return Promise.resolve(counts);
  }

  lockForWrite(id: string): Promise<FeedSellerApplicationRecord | null> {
    this.locks.push(id);
    return this.find(id);
  }

  approve(
    id: string,
    decision: Readonly<{ actorId: string; at: Date }>,
  ): Promise<void> {
    const row = this.get(id);
    this.rows.set(id, {
      ...row,
      status: 'approved',
      decidedAt: decision.at,
      decidedBy: decision.actorId,
    });
    this.sellers.add(row.userId);
    return Promise.resolve();
  }

  reject(
    id: string,
    decision: Readonly<{
      reasonCode: FeedRejectionReason;
      note: string | null;
      actorId: string;
      at: Date;
    }>,
  ): Promise<void> {
    this.rows.set(id, {
      ...this.get(id),
      status: 'rejected',
      rejectionReasonCode: decision.reasonCode,
      rejectionNote: decision.note,
      decidedAt: decision.at,
      decidedBy: decision.actorId,
    });
    return Promise.resolve();
  }

  private get(id: string): FeedSellerApplicationRecord {
    const row = this.rows.get(id);
    if (row === undefined) throw new Error(`No application ${id}`);
    return row;
  }
}
