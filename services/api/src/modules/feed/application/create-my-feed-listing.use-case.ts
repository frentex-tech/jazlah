import { Inject, Injectable } from '@nestjs/common';
import { hashRequestBody } from '@common/crypto/hash-request-body';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { IdempotencyRunner } from '@infra/database/idempotency-runner';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { checkFeedListingFields } from '../domain/check-feed-listing-fields';
import type { FeedListingFields } from '../domain/feed-listing-fields.type';
import {
  FEED_LISTING_IMAGES,
  type FeedListingImages,
} from '../domain/ports/feed-listing-images.port';
import {
  FEED_LISTINGS,
  type FeedListingRepository,
} from '../domain/ports/feed-listing.repository.port';
import {
  FEED_SETTINGS,
  type FeedSettingsRepository,
} from '../domain/ports/feed-settings.repository.port';
import { addFeedListingDays } from './add-feed-listing-days';
import { assertFeedListingImages } from './assert-feed-listing-images';
import { assertFeedListingLimit } from './assert-feed-listing-limit';
import { assertFeedListingType } from './assert-feed-listing-type';
import { assertMyFeedListing } from './assert-my-feed-listing';
import { FeedEligibility } from './feed-eligibility';
import { FeedListingViews } from './feed-listing-views';
import type { MyFeedListingView } from './my-feed-listing-view.type';

const OPERATION = 'feed-listing-create';

/**
 * `POST /customer/feed/my/listings` (feed.md §4.4): an approved seller's new `active`
 * listing, live for `listingDays`, within `maxActiveListings`. The Idempotency-Key
 * (per user) answers a retry with the first listing and `created: false` (200, O-1); the
 * same key with another body is IDEMPOTENCY_KEY_REUSED. Checks the ban (K-11).
 */
@Injectable()
export class CreateMyFeedListingUseCase {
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
    @Inject(FEED_SETTINGS)
    private readonly settings: Pick<FeedSettingsRepository, 'get'>,
    @Inject(FeedListingViews)
    private readonly views: Pick<FeedListingViews, 'mineOne'>,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(IdempotencyRunner)
    private readonly idempotency: Pick<IdempotencyRunner, 'runOnce'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(
    userId: string,
    fields: FeedListingFields,
    idempotencyKey: string,
  ): Promise<{ listing: MyFeedListingView; created: boolean }> {
    // FEED_BANNED before FEED_SELLER_REQUIRED (moderation.md §5.5).
    await this.eligibility.assertNotBanned(userId);
    await this.eligibility.assertSeller(userId);
    // Set only when the work runs: a repeat of a committed key returns the stored id (O-1).
    let created = false;
    const { listingId } = await this.transactions.run(() =>
      this.idempotency.runOnce(
        OPERATION,
        `${userId}:${idempotencyKey}`,
        async () => {
          checkFeedListingFields(fields);
          await assertFeedListingType(this.listings, fields.typeId);
          await assertFeedListingImages(
            { images: this.images, listings: this.listings },
            fields.imageMediaIds,
            userId,
            null,
          );
          const now = this.clock.now();
          const { listingDays, maxActiveListings } = await this.settings.get();
          await assertFeedListingLimit(
            this.listings,
            userId,
            maxActiveListings,
            now,
          );
          created = true;
          return {
            listingId: await this.listings.create(
              userId,
              fields,
              addFeedListingDays(now, listingDays),
            ),
          };
        },
        hashRequestBody(fields),
      ),
    );
    return {
      listing: await this.views.mineOne(
        assertMyFeedListing(await this.listings.findById(listingId), userId),
      ),
      created,
    };
  }
}
