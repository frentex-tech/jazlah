import type { FeedBuyRequestStatus } from '../domain/feed-buy-request-status.type';
import type { FeedBuyRequest } from '../domain/feed-buy-request.type';

/** A buy request as a response shows it: the status as of now (D-7) and the requester's first name (D-4). */
export interface FeedBuyRequestView {
  request: FeedBuyRequest;
  status: FeedBuyRequestStatus;
  requesterFirstName: string | null;
  /** From `near`, 0.1 km; null without `near` or a location. */
  distanceKm: number | null;
}
