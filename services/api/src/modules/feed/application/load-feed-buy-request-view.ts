import { buyRequestStatusAt } from '../domain/feed-buy-request.state-machine';
import type { FeedBuyRequest } from '../domain/feed-buy-request.type';
import type { FeedFirstNames } from '../domain/ports/feed-first-names.port';
import type { FeedBuyRequestView } from './feed-buy-request-view.type';

/** One request's view at `now`, with no distance (the owner and detail routes). */
export async function loadFeedBuyRequestView(
  names: FeedFirstNames,
  request: FeedBuyRequest,
  now: Date,
): Promise<FeedBuyRequestView> {
  const firstNames = await names.firstNamesOf([request.requesterId]);
  return {
    request,
    status: buyRequestStatusAt(request, now),
    requesterFirstName: firstNames.get(request.requesterId) ?? null,
    distanceKm: null,
  };
}
