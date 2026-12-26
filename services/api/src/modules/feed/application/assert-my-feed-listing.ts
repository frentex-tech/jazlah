import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { FeedListing } from '../domain/feed-listing.type';

/** The caller's own listing, or NOT_FOUND for none and for another user's (feed.md §4.4). */
export function assertMyFeedListing(
  listing: FeedListing | null,
  userId: string,
): FeedListing {
  if (listing?.sellerId !== userId) throw new AppError(ErrorCode.NOT_FOUND);
  return listing;
}
