import { Money } from '@common/money/money';
import type { Refundable } from './refundable.type';
import type { RefundRecord } from './refund-record.type';

/**
 * What can still be refunded (`Refundable`) from what was paid and the refunds so far:
 * the captured online payment, the wallet part and the cash couriers collected (a COD
 * order delivered; it goes back to the wallet only, never the card).
 */
export function refundableOf(paid: {
  walletHeld: Money;
  /** Cash collected on delivery; zero for none. */
  cashCollected?: Money;
  payment: Readonly<{ id: string; amount: Money; captured: boolean }> | null;
  refunds: readonly RefundRecord[];
}): Refundable {
  const live = paid.refunds.filter((refund) => refund.status !== 'failed');
  const captured = paid.payment?.captured === true ? paid.payment : null;
  const total = (captured?.amount ?? Money.zero())
    .add(paid.walletHeld)
    .add(paid.cashCollected ?? Money.zero())
    .subtract(Money.sum(live.map((refund) => refund.amount)));
  const cardRefunded =
    captured === null
      ? Money.zero()
      : Money.sum(
          live
            .filter((refund) => refund.paymentId === captured.id)
            .map((refund) => refund.amount),
        );
  const cardRemaining =
    captured === null ? Money.zero() : captured.amount.subtract(cardRefunded);
  if (captured === null || cardRemaining.halalas <= 0 || total.halalas <= 0) {
    return {
      total: total.halalas > 0 ? total : Money.zero(),
      card: Money.zero(),
      cardPaymentId: null,
    };
  }
  return {
    total,
    card: Money.min([cardRemaining, total]) ?? Money.zero(),
    cardPaymentId: captured.id,
  };
}
