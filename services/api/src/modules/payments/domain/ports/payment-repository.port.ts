import type { PaymentAttempt } from '../payment-attempt.type';
import type { PaymentEventRecord } from '../payment-event-record.type';

export const PAYMENT_REPOSITORY = Symbol('PAYMENT_REPOSITORY');

export interface PaymentRepository {
  create(
    payment: Pick<
      PaymentAttempt,
      'orderId' | 'provider' | 'method' | 'amount' | 'createdAt' | 'webLocale'
    >,
    idempotencyKey: string,
  ): Promise<PaymentAttempt>;
  find(id: string): Promise<PaymentAttempt | null>;
  latest(orderId: string): Promise<PaymentAttempt | null>;
  lockForWrite(id: string): Promise<PaymentAttempt | null>;
  storeIntent(
    id: string,
    providerRef: string,
    redirectUrl: string,
  ): Promise<void>;
  move(
    payment: PaymentAttempt,
    status: PaymentAttempt['status'],
  ): Promise<void>;
  recordEvent(event: PaymentEventRecord): Promise<void>;
  startRefund(payment: PaymentAttempt): Promise<void>;
  hasPendingRefund(paymentId: string): Promise<boolean>;
  completeRefund(paymentId: string, providerRef: string): Promise<void>;
}
