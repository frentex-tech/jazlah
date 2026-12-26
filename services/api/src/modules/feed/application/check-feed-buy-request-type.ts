import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { FeedTypeRef } from '../domain/feed-type-ref.type';
import type { FeedBuyRequestRepository } from '../domain/ports/feed-buy-request.repository.port';

/**
 * The type a new request, or an edit that changes the type, names (feed.md §3.1):
 * VALIDATION_FAILED on `typeId` (constraint `isFeedType`) when unknown, 422
 * FEED_TYPE_HIDDEN with `{typeId}` when hidden.
 */
export async function checkFeedBuyRequestType(
  requests: Pick<FeedBuyRequestRepository, 'typeOf'>,
  typeId: string,
): Promise<FeedTypeRef> {
  const type = await requests.typeOf(typeId);
  if (type === null) {
    throw new AppError(ErrorCode.VALIDATION_FAILED, {
      details: [{ field: 'typeId', constraints: ['isFeedType'] }],
    });
  }
  if (type.isHidden) {
    throw new AppError(ErrorCode.FEED_TYPE_HIDDEN, { details: { typeId } });
  }
  return type;
}
