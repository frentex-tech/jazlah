import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { buyRequestStatusAt } from '../domain/feed-buy-request.state-machine';
import { feedBuyRequestTitles } from '../domain/feed-buy-request-titles';
import type { FeedBuyRequest } from '../domain/feed-buy-request.type';
import { feedListingStatusAsOf } from '../domain/feed-listing-status-as-of';
import type { FeedListing } from '../domain/feed-listing.type';
import type { FeedPost } from '../domain/feed-post.type';
import type { FeedPostRef } from '../domain/feed-post-ref.type';
import type { FeedPostRemoval } from '../domain/feed-post-removal.type';
import {
  FEED_BUY_REQUESTS,
  type FeedBuyRequestRepository,
} from '../domain/ports/feed-buy-request.repository.port';
import {
  FEED_LISTINGS,
  type FeedListingRepository,
} from '../domain/ports/feed-listing.repository.port';
import {
  FEED_POST_REMOVALS,
  type FeedPostRemovals,
} from '../domain/ports/feed-post-removals.port';

/**
 * Listings and buy requests as moderation (#150) reads and changes them. Writes run in
 * the caller's transaction after `lockForWrite`; the caller checks the status first
 * (remove: not `removed`/`deleted`; restore: `removed`). Restore takes no
 * `maxActiveListings` check (moderation.md §5.3).
 */
@Injectable()
export class FeedPostsForModeration {
  constructor(
    @Inject(FEED_LISTINGS)
    private readonly listings: Pick<
      FeedListingRepository,
      'findById' | 'lockForWrite'
    >,
    @Inject(FEED_BUY_REQUESTS)
    private readonly requests: Pick<
      FeedBuyRequestRepository,
      'findById' | 'lockById'
    >,
    @Inject(FEED_POST_REMOVALS) private readonly removals: FeedPostRemovals,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  /** The post in any status (`deleted` included); null for none. */
  async find(ref: FeedPostRef): Promise<FeedPost | null> {
    return ref.type === 'feed_listing'
      ? listingPost(await this.listings.findById(ref.id))
      : requestPost(await this.requests.findById(ref.id));
  }

  /**
   * Whether `viewerId` may see the post, as the signed-in detail decides (feed.md §4.2):
   * the owner sees a listing in any status but `deleted` and a request in any status;
   * anyone else needs it live as of now (`active` / `open`) and the owner's account on.
   */
  async isVisibleTo(ref: FeedPostRef, viewerId: string): Promise<boolean> {
    const now = this.clock.now();
    // #150: feedBanned owner hides the post from others too.
    if (ref.type === 'feed_listing') {
      const listing = await this.listings.findById(ref.id);
      if (listing === null) return false;
      return listing.sellerId === viewerId
        ? listing.status !== 'deleted'
        : listing.seller.active &&
            feedListingStatusAsOf(listing, now) === 'active';
    }
    const request = await this.requests.findById(ref.id);
    if (request === null) return false;
    return (
      request.requesterId === viewerId ||
      (request.requesterActive && buyRequestStatusAt(request, now) === 'open')
    );
  }

  /** The post with its row locked (SELECT … FOR UPDATE) for the rest of the transaction; null for none. */
  async lockForWrite(ref: FeedPostRef): Promise<FeedPost | null> {
    return ref.type === 'feed_listing'
      ? listingPost(await this.listings.lockForWrite(ref.id))
      : requestPost(await this.requests.lockById(ref.id));
  }

  /** Sets a locked post to `removed` with the `removed_*` columns; the post as stored. */
  async remove(ref: FeedPostRef, removal: FeedPostRemoval): Promise<FeedPost> {
    await this.removals.remove(ref, removal);
    return this.stored(ref);
  }

  /**
   * Restores a locked `removed` post: a listing to `active` (also one paused before) and
   * a request to `open` when `expiresAt > at`, else `expired`; `removed_*` cleared.
   */
  async restore(ref: FeedPostRef, at: Date): Promise<FeedPost> {
    if (ref.type === 'feed_listing') {
      const listing = await this.listings.findById(ref.id);
      if (listing === null) throw new Error(`Listing ${ref.id} vanished`);
      await this.removals.restoreListing(
        ref.id,
        isLiveAt(listing.expiresAt, at) ? 'active' : 'expired',
      );
    } else {
      const request = await this.requests.findById(ref.id);
      if (request === null) throw new Error(`Buy request ${ref.id} vanished`);
      await this.removals.restoreBuyRequest(
        ref.id,
        isLiveAt(request.expiresAt, at) ? 'open' : 'expired',
      );
    }
    return this.stored(ref);
  }

  private async stored(ref: FeedPostRef): Promise<FeedPost> {
    const post = await this.find(ref);
    if (post === null) throw new Error(`Post ${ref.type} ${ref.id} vanished`);
    return post;
  }
}

/** D-7: live means `expiresAt > at`. */
function isLiveAt(expiresAt: Date, at: Date): boolean {
  return expiresAt.getTime() > at.getTime();
}

function listingPost(listing: FeedListing | null): FeedPost | null {
  return listing === null
    ? null
    : {
        type: 'feed_listing',
        id: listing.id,
        ownerId: listing.sellerId,
        title: listing.title,
        titleEn: listing.title,
        status: listing.status,
      };
}

function requestPost(request: FeedBuyRequest | null): FeedPost | null {
  if (request === null) return null;
  const { titleAr, titleEn } = feedBuyRequestTitles(request);
  return {
    type: 'feed_buy_request',
    id: request.id,
    ownerId: request.requesterId,
    title: titleAr,
    titleEn,
    status: request.status,
  };
}
