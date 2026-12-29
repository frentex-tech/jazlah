import type { PaymentAttempt } from '../payment-attempt.type';
import type { PaymentEventRecord } from '../payment-event-record.type';
import type { VerifiedPaymentStatus } from '../verified-payment-status.type';

/**
 * Applies a verified status to the payment of a visit fee (visits.md §4.1). Declared here
 * and provided by the visits module (global), as `CHARITY_PAYMENT_STATUS` is, so the
 * payments webhook in orders reaches it without importing visits.
 */
export const VISIT_PAYMENT_STATUS = Symbol('VISIT_PAYMENT_STATUS');

export interface VisitPaymentStatus {
  execute(
    attempt: PaymentAttempt,
    status: VerifiedPaymentStatus,
    event?: PaymentEventRecord,
  ): Promise<void>;
}
