import type { FeedBuyRequestView } from '../application/feed-buy-request-view.type';
import type { FeedLocation } from '../domain/feed-location.type';
import type { FeedBuyRequestResponseDto } from './dto/feed-buy-request-response.dto';
import { toFeedTypeRefResponse } from './to-feed-type-ref-response';

/** D-5: 2 decimals, about 1 km. */
function rounded(location: FeedLocation): FeedLocation {
  return {
    latitude: Math.round(location.latitude * 100) / 100,
    longitude: Math.round(location.longitude * 100) / 100,
  };
}

/** A request for the public and signed-in shapes (feed.md §3.5): the location rounded, or exact with `exact` (the owner). */
export function toFeedBuyRequestResponse(
  view: FeedBuyRequestView,
  exact = false,
): FeedBuyRequestResponseDto {
  const { request } = view;
  return {
    id: request.id,
    type: toFeedTypeRefResponse(request.type),
    quantity: request.quantity,
    unit: request.unit,
    unitWeightKg: request.unitWeightKg,
    budgetHalalasPerUnit: request.budgetHalalasPerUnit,
    city: request.city,
    location:
      request.location === null
        ? null
        : exact
          ? { ...request.location }
          : rounded(request.location),
    distanceKm: exact ? null : view.distanceKm,
    neededBy: request.neededBy,
    notes: request.notes,
    status: view.status,
    expiresAt: request.expiresAt.toISOString(),
    responsesCount: request.responsesCount,
    requester: { firstName: view.requesterFirstName },
    createdAt: request.createdAt.toISOString(),
  };
}
