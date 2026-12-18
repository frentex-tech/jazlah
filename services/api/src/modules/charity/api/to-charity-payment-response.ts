import type { PaymentResponseDto } from '@modules/payments';
import type { CharityPaymentView } from '../application/charity-payment-view.type';

/** A contribution's payment attempt and, while it can be paid, the provider's page. */
export function toCharityPaymentResponse({
  attempt,
  nextAction,
}: CharityPaymentView): PaymentResponseDto {
  return {
    id: attempt.id,
    method: attempt.method,
    status: attempt.status,
    amountHalalas: attempt.amount.halalas,
    nextAction,
    createdAt: attempt.createdAt,
  };
}
