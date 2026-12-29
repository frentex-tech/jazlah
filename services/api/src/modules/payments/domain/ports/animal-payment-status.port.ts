import type { PaymentAttempt } from '../payment-attempt.type';
import type { PaymentEventRecord } from '../payment-event-record.type';
import type { VerifiedPaymentStatus } from '../verified-payment-status.type';

/**
 * Applies a verified status to a reserved animal's deposit payment (`reservedAnimalId`
 * set, animals.md §4.2). Declared here and provided by the visits module (global), as
 * `CHARITY_PAYMENT_STATUS` is, so the payments webhook in orders reaches it without
 * importing visits.
 */
export const ANIMAL_PAYMENT_STATUS = Symbol('ANIMAL_PAYMENT_STATUS');

export interface AnimalPaymentStatus {
  execute(
    attempt: PaymentAttempt,
    status: VerifiedPaymentStatus,
    event?: PaymentEventRecord,
  ): Promise<void>;
}
