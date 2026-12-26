import { FeedPostAdminQueries } from './application/feed-post-admin-queries';
import { FeedPostsForModeration } from './application/feed-posts-for-moderation';
import { FeedSellerApplicationsForModeration } from './application/feed-seller-applications-for-moderation';
import { FEED_PEOPLE } from './domain/ports/feed-people.port';
import { FEED_POST_ADMIN_ROWS } from './domain/ports/feed-post-admin-rows.port';
import { FEED_POST_REMOVALS } from './domain/ports/feed-post-removals.port';
import { FEED_SELLER_APPLICATION_DESK } from './domain/ports/feed-seller-application-desk.port';
import { FEED_SIGNED_DOCUMENTS } from './domain/ports/feed-signed-documents.port';
import type { FeedModuleParts } from './feed-module-parts.type';
import { MediaServiceFeedSignedDocuments } from './infrastructure/media-service-feed-signed-documents';
import { PrismaFeedPostAdminRows } from './infrastructure/prisma-feed-post-admin-rows';
import { PrismaFeedPostRemovals } from './infrastructure/prisma-feed-post-removals';
import { PrismaFeedSellerApplicationDesk } from './infrastructure/prisma-feed-seller-application-desk';
import { UsersAndStaffFeedPeople } from './infrastructure/users-and-staff-feed-people';

/** The services moderation (#150) reaches feed through, exported from the module ; feed never imports moderation. */
export const FEED_MODERATION_SERVICES = [
  FeedPostsForModeration,
  FeedPostAdminQueries,
  FeedSellerApplicationsForModeration,
];

/**
 * The moderation part of the feed module (moderation.md §5.2, §5.3): no controllers;
 * the three services moderation wraps, and their ports.
 */
export const FEED_MODERATION_PARTS: FeedModuleParts = {
  controllers: [],
  providers: [
    { provide: FEED_POST_REMOVALS, useClass: PrismaFeedPostRemovals },
    { provide: FEED_POST_ADMIN_ROWS, useClass: PrismaFeedPostAdminRows },
    {
      provide: FEED_SELLER_APPLICATION_DESK,
      useClass: PrismaFeedSellerApplicationDesk,
    },
    { provide: FEED_PEOPLE, useClass: UsersAndStaffFeedPeople },
    {
      provide: FEED_SIGNED_DOCUMENTS,
      useClass: MediaServiceFeedSignedDocuments,
    },
    ...FEED_MODERATION_SERVICES,
  ],
};
