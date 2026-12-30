import { Money } from '@common/money/money';
import { assertOccasionCookingIsolated } from './assert-occasion-cooking-isolated';
import type { OccasionRequest } from './occasion-request.type';
import { assertOccasionAction } from './occasion-request.state-machine';
import type { OccasionRequestTransition } from './occasion-request-transition.type';

/**
 * The customer asks for another quote: `quoted` or `expired` → `needs_quote` with
 * `reviewReason: change_request` and the note. The quote is cleared (it stays in the
 * timeline), the deposit share with it, and the price goes back to the estimate: each
 * line at `estimateUnit`, services 0, and the estimate's delivery (what the estimate holds
 * beyond its lines). The linked animal's line is dropped (it was never in the estimate; the use
 * case deletes it and the next quote adds it back), so the view, VAT and carcasses match. Cooked and raw lines together (a request made before the rule):
 * OCCASION_COOKING_MIXED (`assertOccasionCookingIsolated`).
 */
export function requestOccasionChange(
  request: OccasionRequest,
  note: string,
  now: Date,
): OccasionRequestTransition {
  assertOccasionAction(request, 'request_change', 'customer', now);
  assertOccasionCookingIsolated(request.lines);
  // The linked animal's line (P5U2-1) was never in the estimate: dropped, the next quote adds it back.
  const customerLines = request.lines.filter(
    (line) => line.names.reservedAnimalId === undefined,
  );
  const estimateLines = Money.sum(
    customerLines.map((line) =>
      line.estimateUnit.add(line.cookExtraPerUnit).multiply(line.quantity),
    ),
  );
  return {
    request: {
      ...request,
      status: 'needs_quote',
      // An expired request's order was cancelled at expiry; the next first payment makes a new one.
      orderId: null,
      reviewReason: 'change_request',
      changeRequestNote: note,
      lines: customerLines.map((line) => ({
        ...line,
        unit: line.estimateUnit,
      })),
      quoted: null,
      carcassUnit: null,
      services: Money.zero(),
      delivery: request.estimate.subtract(estimateLines),
      quoteNote: null,
      quotedAt: null,
      quotedById: null,
      quoteExpiresAt: null,
      depositPct: null,
      updatedAt: now,
    },
    event: {
      kind: 'change_requested',
      actorType: 'customer',
      actorId: request.userId,
      note,
      at: now,
    },
  };
}
