import type { PaymentAttempt } from '../payment-attempt.type';

/** Read-only queries used by payment recovery jobs (late refunds and cancelled attempt re-checks). */
export const PAYMENT_RECOVERY_REPOSITORY = Symbol(
  'PAYMENT_RECOVERY_REPOSITORY',
);

export interface PaymentRecoveryRepository {
  /** Pending late-capture refunds of order and charity payments (never visit or animal), oldest first. */
  listPendingLateRefunds(
    createdBefore: Date,
    limit: number,
    excludePaymentIds?: readonly string[],
  ): Promise<PaymentAttempt[]>;
  /** Recently cancelled order payment attempts that have a provider reference, oldest updated first. */
  listRecentlyCancelledOrderPayments(
    updatedSince: Date,
    limit: number,
    excludePaymentIds?: readonly string[],
  ): Promise<PaymentAttempt[]>;
}
