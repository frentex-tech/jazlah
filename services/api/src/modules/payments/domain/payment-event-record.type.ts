import type { PaymentAttempt } from './payment-attempt.type';

export interface PaymentEventRecord {
  provider: PaymentAttempt['provider'];
  eventId: string;
  paymentId: string;
  payloadHash: string;
  receivedAt: Date;
}
