import type { OccasionAdminQuote } from './occasion-admin-quote.type';
import { assertOccasionCookingIsolated } from './assert-occasion-cooking-isolated';
import type { OccasionRequest } from './occasion-request.type';
import { assertOccasionAction } from './occasion-request.state-machine';
import type { OccasionRequestTransition } from './occasion-request-transition.type';
import type { OccasionSettings } from './occasion-settings.type';
import { priceOccasion } from './price-occasion';
import { quoteExpiryFrom } from './quote-expiry-from';

/**
 * An admin prices the request (contract §4.2), from `needs_quote` or `expired` (else
 * QUOTE_NOT_ALLOWED): every customer line's unit becomes `carcassUnit` (its `estimateUnit`
 * stays), a linked animal's line (`names.reservedAnimalId`) stays at its agreed price,
 * quoted = the lines + cook extras + services + delivery, the settings'
 * deposit share is taken, and it expires `quoteValidityHours` from now. The review reason
 * and change note stay as they were. Cooked and raw lines together (a request made before
 * the rule): OCCASION_COOKING_MIXED (`assertOccasionCookingIsolated`).
 */
export function quoteOccasionRequest(
  request: OccasionRequest,
  quote: OccasionAdminQuote,
  settings: OccasionSettings,
  adminId: string,
  now: Date,
): OccasionRequestTransition {
  assertOccasionAction(request, 'quote', 'admin', now);
  assertOccasionCookingIsolated(request.lines);
  const lines = request.lines.map((line) => ({
    ...line,
    unit:
      line.names.reservedAnimalId === undefined
        ? quote.carcassUnit
        : line.estimateUnit,
  }));
  const { total } = priceOccasion({
    lines,
    services: quote.services,
    delivery: quote.delivery,
  });
  return {
    request: {
      ...request,
      status: 'quoted',
      // An expired request's order was cancelled at expiry; the next first payment makes a new one.
      orderId: null,
      lines,
      quoted: total,
      carcassUnit: quote.carcassUnit,
      services: quote.services,
      delivery: quote.delivery,
      quoteNote: quote.note,
      quotedAt: now,
      quotedById: adminId,
      quoteExpiresAt: quoteExpiryFrom(now, settings.quoteValidityHours),
      depositPct: settings.depositPct,
      updatedAt: now,
    },
    event: {
      kind: 'quoted',
      actorType: 'admin',
      actorId: adminId,
      note: quote.note,
      at: now,
    },
  };
}
