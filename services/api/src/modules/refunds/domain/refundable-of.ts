import { Money } from '@common/money/money';
import type { RefundCardPart } from './refund-card-part.type';
import type { Refundable } from './refundable.type';
import type { RefundRecord } from './refund-record.type';

type PaidPayment = Readonly<{ id: string; amount: Money; captured: boolean }>;

/**
 * What can still be refunded (`Refundable`) from what was paid and the refunds so far:
 * the captured online payments, the wallet part and the cash couriers collected (a COD
 * order delivered; it goes back to the wallet only, never the card). `payments` are the
 * order's payments newest first (contract §6.4); `payment`, the one payment of an order
 * that has only one, is the same as `payments: [payment]`.
 */
export function refundableOf(paid: {
  walletHeld: Money;
  /** Cash collected on delivery; zero for none. */
  cashCollected?: Money;
  payment?: PaidPayment | null;
  payments?: readonly PaidPayment[];
  refunds: readonly RefundRecord[];
}): Refundable {
  const live = paid.refunds.filter((refund) => refund.status !== 'failed');
  const captured = (
    paid.payments ?? (paid.payment == null ? [] : [paid.payment])
  ).filter((payment) => payment.captured);
  const total = Money.sum(captured.map((payment) => payment.amount))
    .add(paid.walletHeld)
    .add(paid.cashCollected ?? Money.zero())
    .subtract(Money.sum(live.map((refund) => refund.amount)));
  if (total.halalas <= 0) {
    return { total: Money.zero(), card: Money.zero(), cardPaymentId: null };
  }
  // The provider takes several partial refunds up to what it captured (QA H-7); newest first, never above the total.
  const parts: RefundCardPart[] = [];
  let room = total;
  for (const payment of captured) {
    const cardLeft = payment.amount.subtract(
      Money.sum(
        live
          .filter((refund) => refund.paymentId === payment.id)
          .map((refund) => refund.amount),
      ),
    );
    const left = Money.min([cardLeft, room]) ?? Money.zero();
    if (left.halalas <= 0) continue;
    parts.push({ paymentId: payment.id, left });
    room = room.subtract(left);
  }
  const [newest] = parts;
  if (newest === undefined) {
    return { total, card: Money.zero(), cardPaymentId: null };
  }
  const card = Money.sum(parts.map((part) => part.left));
  return parts.length === 1
    ? { total, card, cardPaymentId: newest.paymentId }
    : { total, card, cardPaymentId: newest.paymentId, cardParts: parts };
}
