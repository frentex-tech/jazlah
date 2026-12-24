import type { PaymentAttempt } from '../payment-attempt.type';

/**
 * Tells the occasions module that a payment with an `occasionPart` was captured, so its
 * request moves (deposit → `deposit_paid` or `scheduled`, full or balance → `scheduled`;
 * contract §6.1). Declared here and provided by occasions (global), as
 * `CHARITY_PAYMENT_STATUS` is, so `ApplyPaymentStatusUseCase` in orders reaches it without
 * importing occasions. Called inside the capture's transaction, after the order moved; it
 * is idempotent (a repeat for a request already moved changes nothing).
 */
export const OCCASION_PAYMENT_STATUS = Symbol('OCCASION_PAYMENT_STATUS');

export interface OccasionPaymentStatus {
  captured(payment: PaymentAttempt): Promise<void>;
}
