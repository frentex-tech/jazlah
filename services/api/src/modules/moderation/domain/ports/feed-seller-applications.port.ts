import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import type { AdminSellerApplication } from '../admin-seller-application.type';
import type { SellerApplicationFilter } from '../seller-application-filter.type';
import type { SellerApplicationForDecision } from '../seller-application-for-decision.type';
import type { SellerApplicationStatus } from '../seller-application-status.type';
import type { SellerRejectionReason } from '../seller-rejection-reason.type';

export const FEED_SELLER_APPLICATIONS = Symbol(
  'MODERATION_FEED_SELLER_APPLICATIONS',
);

/**
 * Seller applications as the admin desk reads and decides them (contract §5.2),
 * implemented on the feed module's exports. Writes run inside the caller's transaction;
 * take `lockForWrite` first.
 */
export interface FeedSellerApplications {
  /**
   * Without `status`, `pending` first (oldest first), then the rest newest first, the
   * cursor carrying the group (`rank`); with it, in that group's order.
   */
  list(
    filter: SellerApplicationFilter,
    page: PageRequest,
  ): Promise<Page<AdminSellerApplication>>;

  find(id: string): Promise<AdminSellerApplication | null>;

  /** How many applications per status, whatever the filters (a status with none is 0). */
  counts(): Promise<Record<SellerApplicationStatus, number>>;

  /** The application with its row locked (`SELECT … FOR UPDATE`); null for none. */
  lockForWrite(id: string): Promise<SellerApplicationForDecision | null>;

  /**
   * Sets a locked `pending` application to `approved` (`decided_at`, `decided_by`) and the
   * applicant's `users.is_feed_seller = true`, in the caller's transaction. The caller has
   * checked it is pending.
   */
  approve(
    id: string,
    decision: Readonly<{ actorId: string; at: Date }>,
  ): Promise<void>;

  /** Sets a locked `pending` application to `rejected` with `rejection_reason_code` and `rejection_note`. */
  reject(
    id: string,
    decision: Readonly<{
      reasonCode: SellerRejectionReason;
      note: string | null;
      actorId: string;
      at: Date;
    }>,
  ): Promise<void>;
}
