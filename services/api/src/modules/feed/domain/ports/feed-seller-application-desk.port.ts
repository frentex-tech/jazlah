import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import type { FeedRejectionReason } from '../feed-rejection-reason.type';
import type { FeedSellerApplicationFilter } from '../feed-seller-application-filter.type';
import type { FeedSellerApplicationStatus } from '../feed-seller-application-status.type';
import type { FeedSellerApplicationRecord } from '../feed-seller-application-record.type';

export const FEED_SELLER_APPLICATION_DESK = Symbol(
  'FEED_SELLER_APPLICATION_DESK',
);

/** The admin desk's reads and decisions on `feed_seller_applications` (moderation.md §5.2); writes in the caller's transaction. */
export interface FeedSellerApplicationDesk {
  /**
   * Without `status`: `pending` oldest first, then the rest newest first, the cursor's
   * `rank` carrying the group (0 pending, 1 the rest). With it, that group's order. `q`
   * matches the business name, or the applicant is one of `qUserIds`.
   */
  list(
    filter: FeedSellerApplicationFilter,
    qUserIds: readonly string[],
    page: PageRequest,
  ): Promise<Page<FeedSellerApplicationRecord>>;
  find(id: string): Promise<FeedSellerApplicationRecord | null>;
  /** How many applications per status, all of them (a status with none is 0). */
  counts(): Promise<Record<FeedSellerApplicationStatus, number>>;
  /** Locks the row (SELECT … FOR UPDATE) for the transaction, then reads it. */
  lockForWrite(id: string): Promise<FeedSellerApplicationRecord | null>;
  /** `approved`, `decided_*`, and the applicant's `users.is_feed_seller`. */
  approve(
    id: string,
    decision: Readonly<{ actorId: string; at: Date }>,
  ): Promise<void>;
  /** `rejected`, `decided_*`, `rejection_reason_code` and `rejection_note`. */
  reject(
    id: string,
    decision: Readonly<{
      reasonCode: FeedRejectionReason;
      note: string | null;
      actorId: string;
      at: Date;
    }>,
  ): Promise<void>;
}
