import type { Money } from '@common/money/money';
import type { Order } from './order.type';

/**
 * What an order earns loyalty points on (LOY-API-1): its subtotal after the coupon and
 * points discounts, without the delivery fee.
 */
export function pointsBaseOf(
  order: Pick<Order, 'subtotal' | 'discount' | 'pointsDiscount'>,
): Money {
  return order.subtotal.subtract(order.discount).subtract(order.pointsDiscount);
}
