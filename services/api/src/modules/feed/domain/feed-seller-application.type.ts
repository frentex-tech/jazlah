import type { FeedSellerApplicationStatus } from './feed-seller-application-status.type';
import type { FeedTypeRef } from './feed-type-ref.type';

/** A customer's application to sell feed (feed.md §3.8). */
export interface FeedSellerApplication {
  id: string;
  userId: string;
  businessName: string;
  /** Ten digits, or null when not given. */
  crNumber: string | null;
  city: string;
  /** By `sortOrder`, then the AR name. */
  types: FeedTypeRef[];
  /** A `feed.seller-document` image, or null. */
  documentMediaId: string | null;
  notes: string | null;
  status: FeedSellerApplicationStatus;
  /** A moderation.md §3.5 code, set on reject. */
  rejectionReasonCode: string | null;
  rejectionNote: string | null;
  createdAt: Date;
  /** Null until an admin decides. */
  decidedAt: Date | null;
}
