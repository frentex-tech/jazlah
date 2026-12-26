import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { buyRequestStatusAt } from './feed-buy-request.state-machine';
import type { FeedBuyRequest } from './feed-buy-request.type';

/**
 * A request the public may see: `open` and not expired at `now` (feed.md §4.1). Anything
 * else is FEED_BUY_REQUEST_NOT_FOUND with `details.reason`: its status, or null when unknown
 * or its requester's account is disabled or deleted (O-6).
 */
export function assertVisibleBuyRequest(
  request: FeedBuyRequest | null,
  now: Date,
): FeedBuyRequest {
  const status =
    request === null || !request.requesterActive
      ? null
      : buyRequestStatusAt(request, now);
  if (request === null || status !== 'open') {
    throw new AppError(ErrorCode.FEED_BUY_REQUEST_NOT_FOUND, {
      details: { reason: status },
    });
  }
  return request;
}
