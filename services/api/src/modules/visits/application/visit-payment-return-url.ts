import type { PaymentAttempt } from '@modules/payments';

/**
 * Where the provider sends the customer back after paying a visit fee (visits.md §4.1):
 * `/v1/webhooks/payments/<provider>/return/visit/<bookingId>`, plus `/web/<locale>` for
 * the storefront.
 */
export function visitPaymentReturnUrl(
  payment: Pick<PaymentAttempt, 'provider' | 'webLocale'>,
  bookingId: string,
  base: string,
): string {
  return new URL(
    `/v1/webhooks/payments/${payment.provider}/return/visit/${bookingId}${payment.webLocale ? `/web/${payment.webLocale}` : ''}`,
    base,
  ).href;
}
