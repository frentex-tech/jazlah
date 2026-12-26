import { Inject, Injectable } from '@nestjs/common';
import type { ConversationContextPreview } from '@common/conversation-context/conversation-context.port';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { feedListingHiddenReason } from '../domain/feed-listing-hidden-reason';
import { feedListingStatusAsOf } from '../domain/feed-listing-status-as-of';
import type { FeedListing } from '../domain/feed-listing.type';
import {
  FEED_LISTING_IMAGES,
  type FeedListingImages,
} from '../domain/ports/feed-listing-images.port';
import {
  FEED_LISTINGS,
  type FeedListingRepository,
} from '../domain/ports/feed-listing.repository.port';
import type { FeedContextSource } from './feed-context-source.port';
import { FeedEligibility } from './feed-eligibility';

/**
 * Listings as chat contexts (feed.md §4.6, `FEED_LISTING_CONTEXTS`). Opening a new
 * conversation: any member not banned (`assertMember`, `assertNotBanned`, K-11), the
 * seller is the counterpart; a removed, deleted or unknown listing, or one whose seller's
 * account is off (O-6, `reason: null`), is FEED_LISTING_NOT_FOUND (`details.reason`), a paused or
 * expired one FEED_LISTING_NOT_AVAILABLE (`details.status`). Previews: any status,
 * deleted included, no checks.
 */
@Injectable()
export class FeedListingContexts implements FeedContextSource {
  constructor(
    @Inject(FeedEligibility)
    private readonly eligibility: Pick<
      FeedEligibility,
      'assertMember' | 'assertNotBanned'
    >,
    @Inject(FEED_LISTINGS)
    private readonly listings: Pick<
      FeedListingRepository,
      'findById' | 'findByIds'
    >,
    @Inject(FEED_LISTING_IMAGES)
    private readonly images: Pick<FeedListingImages, 'urlsOf'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async open(
    contextId: string,
    callerId: string,
  ): Promise<{
    counterpartUserId: string;
    preview: ConversationContextPreview;
  }> {
    await this.eligibility.assertMember(callerId);
    await this.eligibility.assertNotBanned(callerId);
    const listing = await this.listings.findById(contextId);
    const status =
      listing === null
        ? null
        : feedListingStatusAsOf(listing, this.clock.now());
    if (
      listing === null ||
      !listing.seller.active ||
      status === 'removed' ||
      status === 'deleted'
    ) {
      throw new AppError(ErrorCode.FEED_LISTING_NOT_FOUND, {
        details: {
          reason: feedListingHiddenReason(status, listing?.seller),
        },
      });
    }
    if (status !== 'active') {
      throw new AppError(ErrorCode.FEED_LISTING_NOT_AVAILABLE, {
        details: { status },
      });
    }
    const urls = await this.images.urlsOf(listing.imageMediaIds.slice(0, 1));
    return {
      counterpartUserId: listing.sellerId,
      preview: toPreview(listing, this.clock.now(), coverOf(listing, urls)),
    };
  }

  async previews(
    contextIds: readonly string[],
  ): Promise<Map<string, ConversationContextPreview>> {
    // A deleted listing is left out, so chat shows its "removed" card (chat.md §3, K-6).
    const listings = await this.listings.findByIds(contextIds);
    return new Map(
      await this.previewsOf(
        listings.filter((listing) => listing.status !== 'deleted'),
      ),
    );
  }

  private async previewsOf(
    listings: readonly FeedListing[],
  ): Promise<[string, ConversationContextPreview][]> {
    const now = this.clock.now();
    const covers = listings.flatMap((listing) =>
      listing.imageMediaIds.slice(0, 1),
    );
    const urls = await this.images.urlsOf(covers);
    return listings.map((listing) => [
      listing.id,
      toPreview(listing, now, coverOf(listing, urls)),
    ]);
  }
}

function coverOf(
  listing: FeedListing,
  urls: ReadonlyMap<string, string>,
): string | null {
  const cover = listing.imageMediaIds[0];
  return cover === undefined ? null : (urls.get(cover) ?? null);
}

function toPreview(
  listing: FeedListing,
  now: Date,
  imageUrl: string | null,
): ConversationContextPreview {
  const status = feedListingStatusAsOf(listing, now);
  return {
    title: listing.title,
    typeName: listing.type.name,
    quantity: listing.quantity,
    // An admin-removed photo may be why it was removed, so chat stops serving it.
    imageUrl: status === 'removed' ? null : imageUrl,
    status,
    available: status === 'active',
    priceHalalasPerUnit: listing.priceHalalasPerUnit,
    unit: listing.unit,
    unitWeightKg: listing.unitWeightKg,
  };
}
