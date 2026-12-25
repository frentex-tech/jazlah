import { Inject, Injectable, Optional } from '@nestjs/common';
import {
  CONVERSATION_COUNT_READER,
  type ConversationCountReader,
} from '@common/conversation-context/conversation-count-reader.port';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { allowedFeedListingActions } from '../domain/feed-listing.state-machine';
import { feedListingStatusAsOf } from '../domain/feed-listing-status-as-of';
import type { FeedListing } from '../domain/feed-listing.type';
import { pricePerKgHalalas } from '../domain/price-per-kg-halalas';
import {
  FEED_LISTING_IMAGES,
  type FeedListingImages,
} from '../domain/ports/feed-listing-images.port';
import type { FeedListingView } from './feed-listing-view.type';
import type { MyFeedListingView } from './my-feed-listing-view.type';
import { toDistanceKm } from './to-distance-km';

/**
 * Builds the listing views the use cases answer with, in one batch per page: the status
 * as of now (D-7), the gallery's public URLs, the price per kg, and for the owner the
 * allowed actions and `conversationsCount` (chat's ConversationCountReader; 0 without it).
 */
@Injectable()
export class FeedListingViews {
  constructor(
    @Inject(FEED_LISTING_IMAGES)
    private readonly images: Pick<FeedListingImages, 'urlsOf'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Optional()
    @Inject(CONVERSATION_COUNT_READER)
    private readonly counts?: ConversationCountReader,
  ) {}

  /** The views of `listings`, in order; `distances` in metres by listing id. */
  async of(
    listings: readonly FeedListing[],
    distances: ReadonlyMap<string, number | null> = new Map(),
  ): Promise<FeedListingView[]> {
    const now = this.clock.now();
    const urls = await this.images.urlsOf(
      listings.flatMap((listing) => listing.imageMediaIds),
    );
    return listings.map((listing) =>
      toView(listing, now, urls, distances.get(listing.id) ?? null),
    );
  }

  /** The view of one listing, `distanceMeters` from `near` (null without). */
  async one(
    listing: FeedListing,
    distanceMeters: number | null = null,
  ): Promise<FeedListingView> {
    const urls = await this.images.urlsOf(listing.imageMediaIds);
    return toView(listing, this.clock.now(), urls, distanceMeters);
  }

  /** The owner's views of `listings`, in order. */
  async mine(listings: readonly FeedListing[]): Promise<MyFeedListingView[]> {
    const [views, counts] = await Promise.all([
      this.of(listings),
      this.countsOf(listings),
    ]);
    return views.map((view) => toMine(view, counts));
  }

  /** The owner's view of one listing. */
  async mineOne(listing: FeedListing): Promise<MyFeedListingView> {
    const [view, counts] = await Promise.all([
      this.one(listing),
      this.countsOf([listing]),
    ]);
    return toMine(view, counts);
  }

  private async countsOf(
    listings: readonly FeedListing[],
  ): Promise<ReadonlyMap<string, number>> {
    return this.counts === undefined || listings.length === 0
      ? new Map()
      : this.counts.countByContexts(
          listings.map((listing) => ({
            contextType: 'feed_listing' as const,
            contextId: listing.id,
          })),
        );
  }
}

function toView(
  listing: FeedListing,
  now: Date,
  urls: ReadonlyMap<string, string>,
  distanceMeters: number | null,
): FeedListingView {
  return {
    listing,
    status: feedListingStatusAsOf(listing, now),
    images: listing.imageMediaIds.flatMap((mediaId) => {
      const url = urls.get(mediaId);
      return url === undefined ? [] : [{ mediaId, url }];
    }),
    pricePerKgHalalas: pricePerKgHalalas(
      listing.priceHalalasPerUnit,
      listing.unit,
      listing.unitWeightKg,
    ),
    distanceKm: toDistanceKm(distanceMeters),
  };
}

function toMine(
  view: FeedListingView,
  counts: ReadonlyMap<string, number>,
): MyFeedListingView {
  return {
    ...view,
    conversationsCount: counts.get(`feed_listing:${view.listing.id}`) ?? 0,
    allowedActions: allowedFeedListingActions(view.status),
  };
}
