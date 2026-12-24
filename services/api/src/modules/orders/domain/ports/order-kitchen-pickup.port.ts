import type { OrderKitchenPickup } from '../order-kitchen-pickup.type';

export const ORDER_KITCHEN_PICKUP = Symbol('ORDER_KITCHEN_PICKUP');

/**
 * The kitchen a cooking order's shipment leaves from (contract kitchens.md §6): null
 * when the order has no cooking job or the job no kitchen. Bound by the cooking module,
 * read by the delivery module's ready effect. Reads only.
 */
export interface OrderKitchenPickupReader {
  kitchenPickupOf(orderId: string): Promise<OrderKitchenPickup | null>;
}
