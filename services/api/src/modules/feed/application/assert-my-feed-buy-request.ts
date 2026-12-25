import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { FeedBuyRequest } from '../domain/feed-buy-request.type';

/** The caller's own request, or NOT_FOUND (unknown, or another customer's: feed.md §4.5). */
export function assertMyFeedBuyRequest(
  request: FeedBuyRequest | null,
  userId: string,
): FeedBuyRequest {
  if (request?.requesterId !== userId) throw new AppError(ErrorCode.NOT_FOUND);
  return request;
}
