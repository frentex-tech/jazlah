import type { FeedBuyRequest } from '../feed-buy-request.type';
import type { FeedListing } from '../feed-listing.type';
import type { FeedPostRef } from '../feed-post-ref.type';
import type { FeedPostRemoval } from '../feed-post-removal.type';
import type { FeedPostRemovals } from '../ports/feed-post-removals.port';
import type { InMemoryFeedBuyRequests } from './in-memory-feed-buy-requests.fake';
import type { InMemoryFeedListings } from './in-memory-feed-listings.fake';

/** FeedPostRemovals writing into the in-memory listings and requests (unit tests only); `removedBy` records the actor per post id. */
export class InMemoryFeedPostRemovals implements FeedPostRemovals {
  readonly removedBy = new Map<string, string>();

  constructor(
    private readonly listings: InMemoryFeedListings,
    private readonly requests: InMemoryFeedBuyRequests,
  ) {}

  remove(ref: FeedPostRef, removal: FeedPostRemoval): Promise<void> {
    const fields = {
      status: 'removed',
      removedReasonCode: removal.reasonCode,
      removedNote: removal.note,
    } as const;
    this.removedBy.set(ref.id, removal.actorId);
    if (ref.type === 'feed_listing') this.patchListing(ref.id, fields);
    else this.patchRequest(ref.id, fields);
    return Promise.resolve();
  }

  restoreListing(id: string, status: 'active' | 'expired'): Promise<void> {
    this.removedBy.delete(id);
    this.patchListing(id, {
      status,
      removedReasonCode: null,
      removedNote: null,
    });
    return Promise.resolve();
  }

  restoreBuyRequest(id: string, status: 'open' | 'expired'): Promise<void> {
    this.removedBy.delete(id);
    this.patchRequest(id, {
      status,
      removedReasonCode: null,
      removedNote: null,
    });
    return Promise.resolve();
  }

  private patchListing(id: string, fields: Partial<FeedListing>): void {
    const row = this.listings.rows.get(id);
    if (row === undefined) throw new Error(`No listing ${id}`);
    this.listings.rows.set(id, { ...row, ...fields });
  }

  private patchRequest(id: string, fields: Partial<FeedBuyRequest>): void {
    const row = this.requests.rows.get(id);
    if (row === undefined) throw new Error(`No buy request ${id}`);
    this.requests.rows.set(id, { ...row, ...fields });
  }
}
