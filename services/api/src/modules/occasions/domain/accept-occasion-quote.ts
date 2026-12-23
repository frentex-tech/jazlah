import type { OccasionRequest } from './occasion-request.type';
import { assertOccasionAction } from './occasion-request.state-machine';
import type { OccasionRequestTransition } from './occasion-request-transition.type';

/** The customer accepts the quote: `quoted` → `accepted`, only before `quoteExpiresAt` (else OCCASION_QUOTE_EXPIRED). */
export function acceptOccasionQuote(
  request: OccasionRequest,
  now: Date,
): OccasionRequestTransition {
  assertOccasionAction(request, 'accept', 'customer', now);
  return {
    request: { ...request, status: 'accepted', updatedAt: now },
    event: {
      kind: 'accepted',
      actorType: 'customer',
      actorId: request.userId,
      note: null,
      at: now,
    },
  };
}
