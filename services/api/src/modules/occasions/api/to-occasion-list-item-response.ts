import { formatOccasionNumber } from '../domain/format-occasion-number';
import { allowedOccasionActions } from '../domain/occasion-request.state-machine';
import type { OccasionPickupPoint } from '../domain/occasion-pickup-point.type';
import type { OccasionRequest } from '../domain/occasion-request.type';
import type { OccasionListItemResponseDto } from './dto/occasion-list-item-response.dto';
import { toOccasionCity } from './to-occasion-city';
import { toOccasionSummary } from './to-occasion-summary';

/**
 * A row of the customer's list; `nextAction` is the first of the detail's `allowedActions`
 * at `now`; `city` as the detail's (`toOccasionCity`, the pickup point's for pickup).
 */
export function toOccasionListItemResponse(
  request: OccasionRequest,
  now: Date,
  pickupPoint: OccasionPickupPoint | null,
): OccasionListItemResponseDto {
  return {
    id: request.id,
    number: formatOccasionNumber(request.number),
    status: request.status,
    type: request.type,
    summary: toOccasionSummary(request.lines),
    city: toOccasionCity(request, pickupPoint),
    eventDate: request.eventDate,
    totalHalalas: (request.quoted ?? request.estimate).halalas,
    quoteExpiresAt: request.quoteExpiresAt?.toISOString() ?? null,
    nextAction: allowedOccasionActions(request, 'customer', now)[0] ?? null,
    createdAt: request.createdAt.toISOString(),
  };
}
