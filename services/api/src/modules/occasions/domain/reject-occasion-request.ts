import type { OccasionRequest } from './occasion-request.type';
import { assertOccasionAction } from './occasion-request.state-machine';
import type { OccasionRequestTransition } from './occasion-request-transition.type';

/** An admin rejects a request with no order: → `cancelled`, `cancelledBy: admin`, with the reason (a `rejected` timeline row). */
export function rejectOccasionRequest(
  request: OccasionRequest,
  reason: string,
  adminId: string,
  now: Date,
): OccasionRequestTransition {
  assertOccasionAction(request, 'reject', 'admin', now);
  return {
    request: {
      ...request,
      status: 'cancelled',
      cancelledBy: 'admin',
      cancelReason: reason,
      updatedAt: now,
    },
    event: {
      kind: 'rejected',
      actorType: 'admin',
      actorId: adminId,
      note: reason,
      at: now,
    },
  };
}
