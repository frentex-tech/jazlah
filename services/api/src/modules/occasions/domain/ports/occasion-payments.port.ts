import type { OccasionOrderPayment } from '../occasion-order-payment.type';
import type { OccasionPaymentIntent } from '../occasion-payment-intent.type';
import type { OccasionPaymentNextAction } from '../occasion-payment-next-action.type';
import type { OccasionPaymentStart } from '../occasion-payment-start.type';

export const OCCASION_PAYMENTS = Symbol('OCCASION_PAYMENTS');

/** Online payments of a request's order (payments module and the payments integration), opened as charity opens its own (contract §6.1). */
export interface OccasionPayments {
  /** Whether an online payment can be taken now (a provider is active). */
  isAvailable(): boolean;

  /** Stores an `initiated` payment of the part, in the caller's transaction. */
  start(payment: OccasionPaymentStart): Promise<OccasionOrderPayment>;

  find(paymentId: string): Promise<OccasionOrderPayment | null>;

  /**
   * Asks the provider for an `initiated` payment's status and applies it as the payments
   * webhook would (`ApplyPaymentStatusUseCase`), as an ordinary order's retry reconciles.
   * Outside any transaction. True when the provider answered (a status, or that it knows
   * none) or the payment already moved on; false while the provider is unavailable.
   */
  settle(paymentId: string): Promise<boolean>;

  /**
   * Cancels an attempt still `initiated` (under its row lock, in the caller's transaction,
   * after the order's and the request's locks); nothing once it moved on. A capture that
   * comes after is late and refunded whole.
   */
  cancelStale(paymentId: string): Promise<void>;

  /**
   * The provider's page for an `initiated` payment: the one it already made for our
   * payment id, or a new one. Outside any transaction. Null when it can't be opened now
   * (no public base URL, the provider is unavailable, or the payment moved on).
   */
  openIntent(
    paymentId: string,
    lang: 'ar' | 'en',
  ): Promise<OccasionPaymentIntent | null>;

  /**
   * Keeps the page on the payment while it is still `initiated` (under its row lock, in
   * the caller's transaction) and answers it; null once it moved on.
   */
  keepIntent(
    paymentId: string,
    intent: OccasionPaymentIntent,
  ): Promise<OccasionPaymentNextAction | null>;
}
