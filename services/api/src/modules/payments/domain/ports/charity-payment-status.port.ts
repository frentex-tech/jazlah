import type { PaymentAttempt } from '../payment-attempt.type';
import type { PaymentEventRecord } from '../payment-event-record.type';
import type { VerifiedPaymentStatus } from '../verified-payment-status.type';

/**
 * Applies a verified status to the payment of a Sahm Al-Khair contribution. Declared
 * here and provided by the charity module (global), so the payments webhook in orders
 * reaches it without importing charity: charity's files reach orders through settings
 * and customers, and an import back would be a cycle.
 */
export const CHARITY_PAYMENT_STATUS = Symbol('CHARITY_PAYMENT_STATUS');

export interface CharityPaymentStatus {
  execute(
    attempt: PaymentAttempt,
    status: VerifiedPaymentStatus,
    event?: PaymentEventRecord,
  ): Promise<void>;
  /** Completes a pending late-capture refund for a charity payment after commit. */
  completeLateRefund(
    attempt: PaymentAttempt,
    providerRef: string,
  ): Promise<void>;
}
