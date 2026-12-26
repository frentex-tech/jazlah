import type { FeedSellerApplication } from '../feed-seller-application.type';
import type { NewFeedSellerApplication } from '../new-feed-seller-application.type';

export const FEED_SELLER_APPLICATIONS = Symbol('FEED_SELLER_APPLICATIONS');

/** The seller applications (`feed_seller_applications` and their types). */
export interface FeedSellerApplicationsRepository {
  /** The user's newest application, or null. */
  latestOf(userId: string): Promise<FeedSellerApplication | null>;
  /**
   * Adds a `pending` application with its types, inside the caller's transaction; null
   * when the user already has a pending one (the partial unique index; nothing written).
   */
  createPending(
    application: NewFeedSellerApplication,
  ): Promise<FeedSellerApplication | null>;
}
