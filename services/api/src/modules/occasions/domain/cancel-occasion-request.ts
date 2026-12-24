import type { OccasionActionContext } from './occasion-action-context.type';
import type { OccasionRequest } from './occasion-request.type';
import { assertOccasionAction } from './occasion-request.state-machine';
import type { OccasionRequestTransition } from './occasion-request-transition.type';

/**
 * The customer cancels a request → `cancelled`, `cancelledBy: customer`: one with no
 * order (nothing to refund), or one whose order is still cancellable (`context`; the
 * caller cancels the order, with its refund, in the same transaction).
 */
export function cancelOccasionRequest(
  request: OccasionRequest,
  reason: string | null,
  now: Date,
  context?: OccasionActionContext,
): OccasionRequestTransition {
  assertOccasionAction(request, 'cancel', 'customer', now, context);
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
