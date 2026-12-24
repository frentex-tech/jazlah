import type { Order } from '@modules/orders';

/** An Eid al-Adha order (#131): it has a slot, or is of type `adha`. */
export function isAdhaOrder(
  order: Pick<Order, 'adhaSlotId' | 'orderType'>,
): boolean {
  return order.adhaSlotId !== null || order.orderType === 'adha';
}
