import type {
  FeedBuyRequestNotice,
  FeedListingNotice,
  FeedNotices,
} from '../ports/feed-notices.port';

/** FeedNotices that records what was sent (unit tests only). */
export class InMemoryFeedNotices implements FeedNotices {
  readonly expiring: FeedListingNotice[] = [];
  readonly expired: FeedListingNotice[] = [];
  readonly responded: { request: FeedBuyRequestNotice; sellerId: string }[] =
    [];

  listingExpiring(listing: FeedListingNotice): Promise<void> {
    this.expiring.push(listing);
    return Promise.resolve();
  }

  listingExpired(listing: FeedListingNotice): Promise<void> {
    this.expired.push(listing);
    return Promise.resolve();
  }

  buyRequestResponded(
    request: FeedBuyRequestNotice,
    sellerId: string,
  ): Promise<void> {
    this.responded.push({ request, sellerId });
    return Promise.resolve();
  }
}
