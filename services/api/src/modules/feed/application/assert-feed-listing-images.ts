import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { FeedListingImages } from '../domain/ports/feed-listing-images.port';
import type { FeedListingRepository } from '../domain/ports/feed-listing.repository.port';

/**
 * A gallery the user may set on `listingId` (null for a new listing): each file is their
 * ready `feed.listing-image` (MEDIA_NOT_FOUND / MEDIA_NOT_READY), and none is another
 * listing's photo already (MEDIA_NOT_FOUND, `details.mediaId`).
 */
export async function assertFeedListingImages(
  sources: Readonly<{
    images: Pick<FeedListingImages, 'assertUsable'>;
    listings: Pick<FeedListingRepository, 'mediaInUse'>;
  }>,
  mediaIds: readonly string[],
  userId: string,
  listingId: string | null,
): Promise<void> {
  await sources.images.assertUsable(mediaIds, userId);
  const [taken] = await sources.listings.mediaInUse(mediaIds, listingId);
  if (taken !== undefined) {
    throw new AppError(ErrorCode.MEDIA_NOT_FOUND, {
      details: { mediaId: taken },
    });
  }
}
