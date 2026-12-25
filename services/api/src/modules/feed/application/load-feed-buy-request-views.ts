import { buyRequestStatusAt } from '../domain/feed-buy-request.state-machine';
import type { FeedBuyRequest } from '../domain/feed-buy-request.type';
import type { FeedFirstNames } from '../domain/ports/feed-first-names.port';
import type { FeedBuyRequestView } from './feed-buy-request-view.type';

/** Views of `requests` at `now`, the first names in one read; `distancesM` by request id when the board read them. */
export async function loadFeedBuyRequestViews(
  names: FeedFirstNames,
  requests: readonly FeedBuyRequest[],
  now: Date,
  distancesM: ReadonlyMap<string, number | null> = new Map(),
): Promise<FeedBuyRequestView[]> {
  const firstNames =
    requests.length === 0
      ? new Map<string, string | null>()
      : await names.firstNamesOf([
          ...new Set(requests.map((request) => request.requesterId)),
        ]);
  return requests.map((request) => {
    const distanceM = distancesM.get(request.id) ?? null;
    return {
      request,
      status: buyRequestStatusAt(request, now),
      requesterFirstName: firstNames.get(request.requesterId) ?? null,
      distanceKm: distanceM === null ? null : Math.round(distanceM / 100) / 10,
    };
  });
}
