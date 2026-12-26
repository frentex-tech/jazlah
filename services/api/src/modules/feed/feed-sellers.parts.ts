import { CLOCK } from '@common/time/clock.port';
import { SystemClock } from '@common/time/system-clock';
import { AdminFeedSettingsController } from './api/controllers/admin-feed-settings.controller';
import { AdminFeedTypesController } from './api/controllers/admin-feed-types.controller';
import { CustomerFeedSellersController } from './api/controllers/customer-feed-sellers.controller';
import { PublicFeedLookupsController } from './api/controllers/public-feed-lookups.controller';
import { ApplyAsFeedSellerUseCase } from './application/apply-as-feed-seller.use-case';
import { CreateFeedTypeUseCase } from './application/create-feed-type.use-case';
import { GetFeedSettingsUseCase } from './application/get-feed-settings.use-case';
import { GetMyFeedSellerStatusUseCase } from './application/get-my-feed-seller-status.use-case';
import { ListAdminFeedTypesUseCase } from './application/list-admin-feed-types.use-case';
import { ListFeedCitiesUseCase } from './application/list-feed-cities.use-case';
import { ListPublicFeedTypesUseCase } from './application/list-public-feed-types.use-case';
import { UpdateFeedSettingsUseCase } from './application/update-feed-settings.use-case';
import { UpdateFeedTypeUseCase } from './application/update-feed-type.use-case';
import { FEED_CITY_SOURCES } from './domain/ports/feed-city-sources.port';
import { FEED_DOCUMENT_FILES } from './domain/ports/feed-document-files.port';
import { FEED_SELLER_APPLICATIONS } from './domain/ports/feed-seller-applications.repository.port';
import { FEED_SELLER_LISTING_COUNTS } from './domain/ports/feed-seller-listing-counts.port';
import { FEED_SELLERS } from './domain/ports/feed-sellers.port';
import { FEED_SETTINGS } from './domain/ports/feed-settings.repository.port';
import { FEED_TYPES } from './domain/ports/feed-types.repository.port';
import type { FeedModuleParts } from './feed-module-parts.type';
import { MediaServiceFeedDocumentFiles } from './infrastructure/media-service-feed-document-files';
import { PrismaFeedCitySources } from './infrastructure/prisma-feed-city-sources';
import { PrismaFeedSellerApplicationsRepository } from './infrastructure/prisma-feed-seller-applications.repository';
import { PrismaFeedSellerListingCounts } from './infrastructure/prisma-feed-seller-listing-counts';
import { PrismaFeedSettingsRepository } from './infrastructure/prisma-feed-settings.repository';
import { PrismaFeedTypesRepository } from './infrastructure/prisma-feed-types.repository';
import { UsersServiceFeedSellers } from './infrastructure/users-service-feed-sellers';

/**
 * The sellers part of the feed module (feed.md §3.1, §3.8, §4.1, §4.3, §4.7, §6): seller
 * applications and status, feed types, cities and the settings, and the `FEED_SELLERS`,
 * `FEED_SETTINGS` and `FEED_TYPES` ports the other parts read.
 */
export const FEED_SELLERS_PARTS: FeedModuleParts = {
  controllers: [
    CustomerFeedSellersController,
    PublicFeedLookupsController,
    AdminFeedTypesController,
    AdminFeedSettingsController,
  ],
  providers: [
    { provide: CLOCK, useClass: SystemClock },
    { provide: FEED_SELLERS, useClass: UsersServiceFeedSellers },
    { provide: FEED_SETTINGS, useClass: PrismaFeedSettingsRepository },
    { provide: FEED_TYPES, useClass: PrismaFeedTypesRepository },
    {
      provide: FEED_SELLER_APPLICATIONS,
      useClass: PrismaFeedSellerApplicationsRepository,
    },
    {
      provide: FEED_SELLER_LISTING_COUNTS,
      useClass: PrismaFeedSellerListingCounts,
    },
    { provide: FEED_DOCUMENT_FILES, useClass: MediaServiceFeedDocumentFiles },
    { provide: FEED_CITY_SOURCES, useClass: PrismaFeedCitySources },
    ApplyAsFeedSellerUseCase,
    GetMyFeedSellerStatusUseCase,
    ListPublicFeedTypesUseCase,
    ListAdminFeedTypesUseCase,
    CreateFeedTypeUseCase,
    UpdateFeedTypeUseCase,
    ListFeedCitiesUseCase,
    GetFeedSettingsUseCase,
    UpdateFeedSettingsUseCase,
  ],
};
