import type { OrderTimelineEvent } from '../order-timeline-event.type';

export const ORDER_WALLET_EVENTS = Symbol('ORDER_WALLET_EVENTS');

/**
 * What the order's timeline shows of its wallet (QA H-6): the wallet part taken to pay
 * it, and each part given back (a failed or expired payment, a reject, a return). Bound
 * by the wallet module, which owns the ledger and imports orders.
 */
export interface OrderWalletEvents {
  walletEventsOf(orderId: string): Promise<OrderTimelineEvent[]>;
}
