import { CustomerFeedListingsController } from './api/controllers/customer-feed-listings.controller';
import { MyFeedListingsController } from './api/controllers/my-feed-listings.controller';
import { PublicFeedListingsController } from './api/controllers/public-feed-listings.controller';
import { ApplyMyFeedListingActionUseCase } from './application/apply-my-feed-listing-action.use-case';
import { BrowseFeedListingsUseCase } from './application/browse-feed-listings.use-case';
import { CreateMyFeedListingUseCase } from './application/create-my-feed-listing.use-case';
import { ExpireFeedListingsUseCase } from './application/expire-feed-listings.use-case';
import { FEED_LISTING_CONTEXTS } from './application/feed-context-source.port';
import { FeedListingContexts } from './application/feed-listing-contexts';
import { FeedListingViewCounter } from './application/feed-listing-view-counter';
import { FeedListingViews } from './application/feed-listing-views';
import { GetFeedListingDetailUseCase } from './application/get-feed-listing-detail.use-case';
import { GetMyFeedListingUseCase } from './application/get-my-feed-listing.use-case';
import { GetPublicFeedListingUseCase } from './application/get-public-feed-listing.use-case';
import { ListMyFeedListingsUseCase } from './application/list-my-feed-listings.use-case';
import { NotifyExpiringFeedListingsUseCase } from './application/notify-expiring-feed-listings.use-case';
import { UpdateMyFeedListingUseCase } from './application/update-my-feed-listing.use-case';
import { FEED_LISTING_IMAGES } from './domain/ports/feed-listing-images.port';
import { FEED_LISTINGS } from './domain/ports/feed-listing.repository.port';
import { FEED_USER_PHONES } from './domain/ports/feed-user-phones.port';
import type { FeedModuleParts } from './feed-module-parts.type';
import { MediaFeedListingImages } from './infrastructure/media-feed-listing-images';
import { PrismaFeedListingRepository } from './infrastructure/prisma-feed-listing.repository';
import { UsersFeedUserPhones } from './infrastructure/users-feed-user-phones';

/**
 * The listings part of the feed module (feed.md §2.2, §3.2–3.4, §4.1, §4.2, §4.4, §4.6,
 * §7): the owner's listings and actions, public browse and detail, the signed-in detail,
 * `FEED_LISTING_CONTEXTS` for chat, and the expiry and expiring-soon use cases the jobs
 * part runs. CLOCK comes from the sellers part.
 */
export const FEED_LISTINGS_PARTS: FeedModuleParts = {
  controllers: [
    MyFeedListingsController,
    CustomerFeedListingsController,
    PublicFeedListingsController,
  ],
  providers: [
    { provide: FEED_LISTINGS, useClass: PrismaFeedListingRepository },
    { provide: FEED_LISTING_IMAGES, useClass: MediaFeedListingImages },
    { provide: FEED_USER_PHONES, useClass: UsersFeedUserPhones },
    { provide: FEED_LISTING_CONTEXTS, useClass: FeedListingContexts },
    FeedListingViews,
    FeedListingViewCounter,
    CreateMyFeedListingUseCase,
    ListMyFeedListingsUseCase,
    GetMyFeedListingUseCase,
    UpdateMyFeedListingUseCase,
    ApplyMyFeedListingActionUseCase,
    BrowseFeedListingsUseCase,
    GetPublicFeedListingUseCase,
    GetFeedListingDetailUseCase,
    ExpireFeedListingsUseCase,
    NotifyExpiringFeedListingsUseCase,
  ],
};
