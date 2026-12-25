import type { Prisma } from '@infra/database/generated/prisma/client';
import type { FEED_BUY_REQUEST_INCLUDE } from './feed-buy-request-include.constants';

/** A `feed_buy_requests` row read with FEED_BUY_REQUEST_INCLUDE. */
export type FeedBuyRequestRow = Prisma.FeedBuyRequestGetPayload<{
  include: typeof FEED_BUY_REQUEST_INCLUDE;
}>;
