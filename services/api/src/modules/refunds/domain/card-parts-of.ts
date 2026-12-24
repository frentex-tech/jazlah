import type { RefundCardPart } from './refund-card-part.type';
import type { Refundable } from './refundable.type';

/** What each captured payment can still take back, newest first: `cardParts`, or the one payment `cardPaymentId` with `card`. */
export function cardPartsOf(refundable: Refundable): readonly RefundCardPart[] {
  if (refundable.cardParts !== undefined) return refundable.cardParts;
  return refundable.cardPaymentId === null
    ? []
    : [{ paymentId: refundable.cardPaymentId, left: refundable.card }];
}
