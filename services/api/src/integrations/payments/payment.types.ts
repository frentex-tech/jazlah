import type { Money } from '@common/money/money';

export type PaymentProviderName = 'fake' | 'geidea';
export type ProviderPaymentStatus =
  'initiated' | 'captured' | 'failed' | 'cancelled' | 'refunded';
export type PaymentWebhookHeaders = Readonly<
  Record<string, string | string[] | undefined>
>;

export interface CreatePaymentIntent {
  paymentId: string;
  amount: Money;
  returnUrl: string;
  callbackUrl: string;
  lang: 'ar' | 'en';
}

export interface PaymentIntent {
  providerRef: string;
  redirectUrl: string;
}

export interface ProviderStatus {
  providerRef: string;
  status: ProviderPaymentStatus;
  amount: Money;
  redirectUrl: string | null;
}

export interface PaymentWebhookEvent {
  eventId: string;
  providerRef: string;
  merchantReferenceId: string;
  status: ProviderPaymentStatus;
  amount: Money;
}

export interface ProviderRefund {
  providerRef: string;
  status: 'pending' | 'refunded';
}

export const FAKE_PAYMENT_SESSIONS = Symbol('FAKE_PAYMENT_SESSIONS');

export interface FakePaymentSessions {
  session(paymentId: string): Readonly<CreatePaymentIntent> | null;
  resolve(
    paymentId: string,
    decision: 'captured' | 'failed',
  ): {
    rawBody: Buffer;
    headers: Record<string, string>;
    callbackUrl: string;
    returnUrl: string;
  } | null;
}
