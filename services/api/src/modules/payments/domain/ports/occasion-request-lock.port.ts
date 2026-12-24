/**
 * Locks the occasion request of an order (`SELECT … FOR UPDATE`), so the payment capture
 * keeps the one lock order every occasion write keeps: the order, then its request, then
 * the payment (contract §6.1). Declared here and provided by occasions (global), as
 * `OCCASION_PAYMENT_STATUS` is; a no-op for an order with no request.
 */
export const OCCASION_REQUEST_LOCK = Symbol('OCCASION_REQUEST_LOCK');

export interface OccasionRequestLock {
  lockOf(orderId: string): Promise<void>;
}
