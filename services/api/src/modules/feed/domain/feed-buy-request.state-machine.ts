import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { FeedBuyRequestAction } from './feed-buy-request-action.type';
import type { FeedBuyRequestStatus } from './feed-buy-request-status.type';
import type { FeedBuyRequest } from './feed-buy-request.type';

type Subject = Pick<FeedBuyRequest, 'status' | 'expiresAt'>;

/** The status as of `now` (D-7): an `open` request past `expiresAt` reads `expired` before the job writes it. */
export function buyRequestStatusAt(
  request: Subject,
  now: Date,
): FeedBuyRequestStatus {
  return request.status === 'open' && request.expiresAt <= now
    ? 'expired'
    : request.status;
}

/**
 * `allowedActions` for the owner (feed.md §2.3): edit and close while open, nothing after;
 * an owner moderation banned keeps only close (edit answers FEED_BANNED, K-11).
 */
export function buyRequestAllowedActions(
  status: FeedBuyRequestStatus,
  ownerBanned: boolean,
): FeedBuyRequestAction[] {
  if (status !== 'open') return [];
  return ownerBanned ? ['close'] : ['edit', 'close'];
}

/**
 * Whether `action` changes a request in `status` (feed.md §2.3): true for a real move,
 * false for the no-op (closing a closed request answers 200 and changes nothing).
 * Anything else is FEED_BUY_REQUEST_ACTION_NOT_ALLOWED with `{status, action}`.
 */
export function assertBuyRequestAction(
  status: FeedBuyRequestStatus,
  action: FeedBuyRequestAction,
): boolean {
  if (status === 'open') return true;
  if (action === 'close' && status === 'closed') return false;
  throw new AppError(ErrorCode.FEED_BUY_REQUEST_ACTION_NOT_ALLOWED, {
    details: { status, action },
  });
}
