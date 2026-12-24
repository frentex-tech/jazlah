import { Money } from '@common/money/money';
import { estimateOccasion } from './estimate-occasion';
import type { NewOccasionRequest } from './new-occasion-request.type';
import type { OccasionRequestDraft } from './occasion-request-draft.type';
import type { OccasionSettings } from './occasion-settings.type';
import { quoteExpiryFrom } from './quote-expiry-from';

/**
 * A new request as `POST` decides it (contract §3): `needs_quote` with the review reason,
 * or `quoted` at the estimate (`quotedById` null, the settings' deposit share, expiring
 * `quoteValidityHours` from now). The timeline starts with `created` by the customer, then
 * `quoted` by the system on an automatic quote.
 */
export function openOccasionRequest(
  draft: OccasionRequestDraft,
  settings: OccasionSettings,
  now: Date,
): NewOccasionRequest {
  const estimate = estimateOccasion(draft, settings);
  const created = {
    kind: 'created',
    actorType: 'customer',
    actorId: draft.userId,
    note: null,
    at: now,
  } as const;
  const common = {
    ...draft,
    estimate: estimate.total,
    carcassUnit: null,
    services: Money.zero(),
    quoteNote: null,
    quotedById: null,
    changeRequestNote: null,
    orderId: null,
    balanceMethod: null,
    balanceDueAt: null,
    depositPaidAt: null,
    balanceOverdueAt: null,
    cancelledBy: null,
    cancelReason: null,
    createdAt: now,
  };
  if (estimate.reviewReason !== null) {
    return {
      ...common,
      status: 'needs_quote',
      quoted: null,
      quotedAt: null,
      quoteExpiresAt: null,
      depositPct: null,
      reviewReason: estimate.reviewReason,
      events: [created],
    };
  }
  return {
    ...common,
    status: 'quoted',
    quoted: estimate.total,
    quotedAt: now,
    quoteExpiresAt: quoteExpiryFrom(now, settings.quoteValidityHours),
    depositPct: settings.depositPct,
    reviewReason: null,
    events: [
      created,
      {
        kind: 'quoted',
        actorType: 'system',
        actorId: null,
        note: null,
        at: now,
      },
    ],
  };
}
