import type { Money } from '@common/money/money';
import type { Order } from './order.type';
import { walletHeldOf } from './wallet-held-of';

/** The order is paid for (contract §6.3): wallet part held + `cardPaid` (captured, not refunded late) + cash part ≥ total. */
export function isOrderCovered(order: Order, cardPaid: Money): boolean {
  return !walletHeldOf(order)
    .add(cardPaid)
    .add(order.codPart)
    .isLessThan(order.total);
}
