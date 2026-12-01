import type { Money } from '@common/money/money';
import type {
  CreatePaymentIntent,
  PaymentIntent,
  PaymentProviderName,
  PaymentWebhookEvent,
  PaymentWebhookHeaders,
  ProviderRefund,
  ProviderStatus,
} from './payment.types';

export const PAYMENT_PROVIDERS = Symbol('PAYMENT_PROVIDERS');

/** The merchant payment ID is the stable key for creating and fully refunding an attempt. */
export interface PaymentProvider {
  readonly name: PaymentProviderName;
  createIntent(request: CreatePaymentIntent): Promise<PaymentIntent>;
  getStatus(
    reference: { providerRef: string } | { merchantReferenceId: string },
  ): Promise<ProviderStatus | null>;
  refund(
    paymentId: string,
    providerRef: string,
    amount: Money,
  ): Promise<ProviderRefund>;
  verifyWebhook(headers: PaymentWebhookHeaders, rawBody: Buffer): boolean;
  parseWebhook(rawBody: Buffer): PaymentWebhookEvent;
}
