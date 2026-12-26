import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { FeedListingRepository } from '../domain/ports/feed-listing.repository.port';

/**
 * `maxActiveListings` (feed.md §2.2): the seller may have one more live listing, `exceptId`
 * (the listing becoming live again) not counted. Locks the seller first, so two writes
 * at once count each other. FEED_LISTING_LIMIT with `details: {max}`. Inside a transaction.
 */
export async function assertFeedListingLimit(
  listings: Pick<FeedListingRepository, 'lockSeller' | 'countLive'>,
  sellerId: string,
  max: number,
  now: Date,
  exceptId?: string,
): Promise<void> {
  await listings.lockSeller(sellerId);
  if ((await listings.countLive(sellerId, now, exceptId)) >= max) {
    throw new AppError(ErrorCode.FEED_LISTING_LIMIT, { details: { max } });
  }
}
