import { Money } from '@common/money/money';
import type { OrderHistoryEntry } from './order-history-entry.type';
import type { OrderPaidParts } from './order-paid-parts.type';
import type { Order } from './order.type';

/**
 * What the order was paid with (QA R-M-1). The wallet paid what it still holds plus what
 * came back after the order was paid (`walletGivenBack`, a refund); a wallet part given
 * back by a declined, cancelled or expired attempt never paid. The card or cash part is
 * the rest of the total: on the card once the order left `pending_payment` for anything
 * but `cancelled` (it was captured), in cash once a COD order is delivered or collected.
 */
export function orderPaidParts(
  order: Pick<
    Order,
    | 'paymentMethod'
    | 'status'
    | 'total'
    | 'wallet'
    | 'walletRestored'
    | 'walletGivenBack'
  >,
  history: readonly Pick<OrderHistoryEntry, 'from' | 'to'>[],
): OrderPaidParts {
  const walletPaid = order.wallet
    .subtract(order.walletRestored)
    .add(order.walletGivenBack);
  const rest = order.total.subtract(walletPaid);
  const paid =
    order.paymentMethod === 'cod'
      ? order.status === 'delivered' || order.status === 'collected'
      : !history.some((entry) => entry.to === 'pending_payment') ||
        history.some(
          (entry) =>
            entry.from === 'pending_payment' && entry.to !== 'cancelled',
        );
  return {
    walletPaid,
    cardOrCashPaid: paid ? rest : Money.zero(),
    walletGivenBack: order.walletGivenBack,
  };
}
