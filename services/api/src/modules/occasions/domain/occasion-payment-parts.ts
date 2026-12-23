import { isQuoteExpired } from './is-quote-expired';
import type { OccasionPaymentPart } from './occasion-payment-part.type';
import type { OccasionRequest } from './occasion-request.type';
import { splitOccasionDeposit } from './split-occasion-deposit';

/**
 * The detail's `payments[]` while a request has no order (#121): none until it is quoted;
 * then the deposit and the balance, the deposit `due` while the request is `accepted` and
 * its quote still runs, everything else `locked`. #122 reads them from the order's payments.
 */
export function occasionPaymentParts(
  request: Pick<
    OccasionRequest,
    'status' | 'quoted' | 'depositPct' | 'quoteExpiresAt' | 'orderId'
  >,
  now: Date,
): OccasionPaymentPart[] {
  if (request.quoted === null || request.depositPct === null) return [];
  const { deposit, balance } = splitOccasionDeposit(
    request.quoted,
    request.depositPct,
  );
  const due = request.status === 'accepted' && !isQuoteExpired(request, now);
  return [
    { part: 'deposit', status: due ? 'due' : 'locked', amount: deposit },
    { part: 'balance', status: 'locked', amount: balance },
  ];
}
