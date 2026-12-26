import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { checkFeedListingFields } from '../domain/check-feed-listing-fields';
import { planFeedListingAction } from '../domain/feed-listing.state-machine';
import type { FeedListingFields } from '../domain/feed-listing-fields.type';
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
import { assertFeedListingImages } from './assert-feed-listing-images';
import { assertFeedListingType } from './assert-feed-listing-type';
import { assertMyFeedListing } from './assert-my-feed-listing';
import { FeedEligibility } from './feed-eligibility';
import { FeedListingViews } from './feed-listing-views';
import type { MyFeedListingView } from './my-feed-listing-view.type';

/**
 * `PATCH /customer/feed/my/listings/:id` (feed.md §2.2, §4.4): any subset of the fields
 * on an `active`, `paused` or `expired` listing; the status and `expiresAt` stay.
 * `imageMediaIds` replaces the gallery. A new type must be visible. Moving to ton or kg
 * drops the weight, and turning delivery off drops its notes, unless the body sets them.
 */
@Injectable()
export class UpdateMyFeedListingUseCase {
  constructor(
    @Inject(FeedEligibility)
    private readonly eligibility: Pick<
      FeedEligibility,
      'assertSeller' | 'assertNotBanned'
    >,
    @Inject(FEED_LISTINGS)
    private readonly listings: FeedListingRepository,
    @Inject(FEED_LISTING_IMAGES)
    private readonly images: Pick<FeedListingImages, 'assertUsable'>,
    @Inject(FeedListingViews)
    private readonly views: Pick<FeedListingViews, 'mineOne'>,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(
    userId: string,
    id: string,
    changes: Partial<FeedListingFields>,
  ): Promise<MyFeedListingView> {
    // FEED_BANNED before FEED_SELLER_REQUIRED (moderation.md §5.5).
    await this.eligibility.assertNotBanned(userId);
    await this.eligibility.assertSeller(userId);
    await this.transactions.run(async () => {
      const listing = assertMyFeedListing(
        await this.listings.lockForWrite(id),
        userId,
      );
      planFeedListingAction(
        feedListingStatusAsOf(listing, this.clock.now()),
        'edit',
      );
      const write = withDependents(listing, changes);
      checkFeedListingFields({ ...fieldsOf(listing), ...write });
      if (write.typeId !== undefined && write.typeId !== listing.type.id) {
        await assertFeedListingType(this.listings, write.typeId);
      }
      if (write.imageMediaIds !== undefined) {
        await assertFeedListingImages(
          { images: this.images, listings: this.listings },
          write.imageMediaIds,
          userId,
          id,
        );
      }
      await this.listings.update(id, write);
    });
    return this.views.mineOne(
      assertMyFeedListing(await this.listings.findById(id), userId),
    );
  }
}

function fieldsOf(listing: FeedListing): FeedListingFields {
  return {
    typeId: listing.type.id,
    title: listing.title,
    description: listing.description,
    quantity: listing.quantity,
    minOrderQuantity: listing.minOrderQuantity,
    unit: listing.unit,
    unitWeightKg: listing.unitWeightKg,
    priceHalalasPerUnit: listing.priceHalalasPerUnit,
    city: listing.city,
    latitude: listing.latitude,
    longitude: listing.longitude,
    imageMediaIds: listing.imageMediaIds,
    deliveryAvailable: listing.deliveryAvailable,
    deliveryNotes: listing.deliveryNotes,
  };
}

/** The changes, plus the weight and delivery notes a changed unit or delivery drops when the body leaves them out. */
function withDependents(
  listing: FeedListing,
  changes: Partial<FeedListingFields>,
): Partial<FeedListingFields> {
  const unit = changes.unit ?? listing.unit;
  const delivery = changes.deliveryAvailable ?? listing.deliveryAvailable;
  return {
    ...changes,
    ...(changes.unitWeightKg === undefined && (unit === 'ton' || unit === 'kg')
      ? { unitWeightKg: null }
      : {}),
    ...(changes.deliveryNotes === undefined && !delivery
      ? { deliveryNotes: null }
      : {}),
  };
}
