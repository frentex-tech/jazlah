import type { OrderCourier } from '../order-courier.type';

export const ORDER_COURIER_READER = Symbol('ORDER_COURIER_READER');

/**
 * The courier recorded for an order's delivery. Bound by the delivery module, which owns
 * shipments and imports orders (so orders cannot import it).
 */
export interface OrderCourierReader {
  /** Null when the order has no active shipment or no courier was recorded on it. */
  courierOf(orderId: string): Promise<OrderCourier | null>;
}
