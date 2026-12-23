import type { OccasionRequest } from './occasion-request.type';
import { assertOccasionAction } from './occasion-request.state-machine';
import type { OccasionRequestTransition } from './occasion-request-transition.type';

/** The customer cancels a request with no order (#121): → `cancelled`, `cancelledBy: customer`, nothing to refund. */
export function cancelOccasionRequest(
  request: OccasionRequest,
  reason: string | null,
  now: Date,
): OccasionRequestTransition {
  assertOccasionAction(request, 'cancel', 'customer', now);
  return {
    request: {
      ...request,
      status: 'cancelled',
      cancelledBy: 'customer',
      cancelReason: reason,
      updatedAt: now,
    },
    event: {
      kind: 'cancelled',
      actorType: 'customer',
      actorId: request.userId,
      note: reason,
      at: now,
    },
  };
}
