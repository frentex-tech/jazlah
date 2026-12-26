import type { Prisma } from '@infra/database/generated/prisma/client';
import type { FEED_LISTING_INCLUDE } from './feed-listing-include.constants';

/** A `feed_listings` row with FEED_LISTING_INCLUDE. */
export type FeedListingRow = Prisma.FeedListingGetPayload<{
  include: typeof FEED_LISTING_INCLUDE;
}>;
