import type { Money } from '@common/money/money';
import type { Order } from './order.type';

/** What the order still holds from the wallet: taken and not given back. */
export function walletHeldOf(order: Order): Money {
  return order.wallet.subtract(order.walletRestored);
}
