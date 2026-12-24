import type { Money } from '@common/money/money';
import type { OccasionOrderCancel } from '../occasion-order-cancel.type';
import type { OccasionRequest } from '../occasion-request.type';

export const OCCASION_ORDER_DESK = Symbol('OCCASION_ORDER_DESK');

/** What the occasions module asks of the orders and refunds modules (contract §6, §7). Each runs in the caller's transaction. */
export interface OccasionOrderDesk {
  /**
   * Makes the request's order (`CreateOrderUseCase`): an `occasion` order of the platform
   * vendor, `pending_payment` with no payment window, for the event day and window, its
   * lines at the quoted unit prices plus the cook extra, the quote's delivery and services,
   * so its total is the quote. Answers its id.
   */
  place(request: OccasionRequest, method: 'mada' | 'card'): Promise<string>;

  /** Sets the order's cash part (the balance in cash, `SetOrderCashPartUseCase`). */
  setCashPart(orderId: string, amount: Money): Promise<void>;

  /** Cancels the order for its customer with everything paid refunded (`CancelOrderUseCase`); CANCEL_NOT_ALLOWED from `preparing` on. */
  cancelForCustomer(cancel: OccasionOrderCancel): Promise<void>;

  /** Cancels an order still waiting for its first payment, as the system (the quote ran out). */
  cancelUnpaid(orderId: string): Promise<void>;
}
