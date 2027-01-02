import type { PaymentAttempt } from '@modules/payments';

/**
 * Where the provider sends the customer back after paying an animal's deposit
 * (animals.md §4.2): `/v1/webhooks/payments/<provider>/return/animal/<animalId>`,
 * plus `/web/<locale>` for the storefront.
 */
export function animalDepositReturnUrl(
  payment: Pick<PaymentAttempt, 'provider' | 'webLocale'>,
  animalId: string,
  base: string,
): string {
  return new URL(
    `/v1/webhooks/payments/${payment.provider}/return/animal/${animalId}${payment.webLocale ? `/web/${payment.webLocale}` : ''}`,
    base,
  ).href;
}
