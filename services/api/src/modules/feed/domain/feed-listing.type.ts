import type { FeedListingFields } from './feed-listing-fields.type';
import type { FeedListingStatus } from './feed-listing-status.type';
import type { FeedTypeRef } from './feed-type-ref.type';

/** A seller's listing (feed.md §3.2–3.4), as stored: `status` is the stored one (read it through `feedListingStatusAsOf`). */
export interface FeedListing extends Omit<FeedListingFields, 'typeId'> {
  id: string;
  sellerId: string;
  type: FeedTypeRef & { isHidden: boolean };
  status: FeedListingStatus;
  expiresAt: Date;
  viewsCount: number;
  /** Set while removed by an admin (moderation.md §3.5). */
  removedReasonCode: string | null;
  removedNote: string | null;
  /** From the seller's latest approved application, which every seller has (approval is the only way in); `active` is false once the account is disabled, deleted (O-6) or feed-banned. */
  seller: {
    active: boolean;
    /** Feed-banned by an admin (moderation.md K-11); also makes `active` false. */
    banned: boolean;
    name: string;
    city: string;
    sellerSince: Date;
  };
  createdAt: Date;
  updatedAt: Date;
}
