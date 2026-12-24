import type { OccasionActorType } from './occasion-actor-type.type';
import type { OccasionRequest } from './occasion-request.type';
import { occasionRuleFor } from './occasion-request.state-machine';
import type { OccasionRequestTransition } from './occasion-request-transition.type';

/**
 * The request follows its order (contract §3): cancelled → `cancelled` (`cancelledBy` the
 * order's actor, `cancelReason` and the timeline note the order's `reason`), delivered or
 * collected → `fulfilled`. Null when the request already
 * ended (cancelled by the customer's own call, or expired): nothing to change.
 */
export function followOccasionOrder(
  request: OccasionRequest,
  outcome: 'cancelled' | 'fulfilled',
  by: OccasionActorType,
  now: Date,
  reason: string | null,
): OccasionRequestTransition | null {
  const action = outcome === 'cancelled' ? 'close' : 'fulfil';
  if (occasionRuleFor(request, action, 'system', now) === null) return null;
  return {
    request:
      outcome === 'cancelled'
        ? {
            ...request,
            status: 'cancelled',
            cancelledBy: by,
            cancelReason: reason,
            updatedAt: now,
          }
        : { ...request, status: 'fulfilled', updatedAt: now },
    event: {
      kind: outcome,
      actorType: outcome === 'cancelled' ? by : 'system',
      actorId: null,
      note: outcome === 'cancelled' ? reason : null,
      at: now,
    },
  };
}
