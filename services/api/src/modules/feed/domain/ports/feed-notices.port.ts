export const FEED_NOTICES = Symbol('FEED_NOTICES');

/** A listing as a notice needs it. */
export interface FeedListingNotice {
  listingId: string;
  sellerId: string;
  title: string;
  expiresAt: Date;
}

/** A buy request as a notice needs it; the titles are built by the caller (feed.md §7). */
export interface FeedBuyRequestNotice {
  requestId: string;
  requesterId: string;
  /** The seller's conversation on it, which the notice opens (#998). */
  conversationId: string;
  titleAr: string;
  titleEn: string;
}

/**
 * The feed's push + inbox notifications (feed.md §7), written to the notifications outbox
 * inside the caller's transaction, keyed so a repeat sends nothing twice. They send
 * nothing while the `feed` flag is off.
 */
export interface FeedNotices {
  /** `feed_listing_expiring`, keyed by listing + `expiresAt`. */
  listingExpiring(listing: FeedListingNotice): Promise<void>;
  /** `feed_listing_expired`, keyed by listing + `expiresAt`. */
  listingExpired(listing: FeedListingNotice): Promise<void>;
  /** `feed_buy_request_responded`, keyed by request + seller. */
  buyRequestResponded(
    request: FeedBuyRequestNotice,
    sellerId: string,
  ): Promise<void>;
}
