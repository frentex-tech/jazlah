import { Money } from '@common/money/money';
import type { Order } from './order.type';

/**
 * The cash a courier or the pickup counter collects (contract §6.2), the shipment's COD
 * amount: an ordinary COD order its total less the wallet part still held (as before);
 * an occasion order its cash part (`codPart`, a balance chosen as cash); every other
 * order nothing. A cancelled order has nothing left to collect.
 */
export function cashToCollectOf(
  order: Pick<
    Order,
    'paymentMethod' | 'orderType' | 'total' | 'wallet' | 'walletRestored'
  > &
    Partial<Pick<Order, 'codPart' | 'status'>>,
): Money {
  if (order.status === 'cancelled') return Money.zero();
  if (order.paymentMethod === 'cod') {
    return order.total.subtract(order.wallet.subtract(order.walletRestored));
  }
  return order.orderType === 'occasion'
    ? (order.codPart ?? Money.zero())
    : Money.zero();
}
