import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { FeedListingRepository } from '../domain/ports/feed-listing.repository.port';

/** A type a new listing, or an edit that changes the type, may use: VALIDATION_FAILED on `typeId` for none, FEED_TYPE_HIDDEN (`details.typeId`) for a hidden one. */
export async function assertFeedListingType(
  listings: Pick<FeedListingRepository, 'findType'>,
  typeId: string,
): Promise<void> {
  const type = await listings.findType(typeId);
  if (type === null) {
    throw new AppError(ErrorCode.VALIDATION_FAILED, {
      details: [{ field: 'typeId', constraints: ['isFeedType'] }],
    });
  }
  if (type.isHidden) {
    throw new AppError(ErrorCode.FEED_TYPE_HIDDEN, { details: { typeId } });
  }
}
