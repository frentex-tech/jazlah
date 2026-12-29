import type { PaymentResponseDto } from '@modules/payments';
import type { AnimalDepositPaymentView } from '../application/animal-deposit-payment-view.type';

/** A deposit payment attempt and, while it can be paid, the provider's page. */
export function toAnimalDepositPaymentResponse({
  attempt,
  nextAction,
}: AnimalDepositPaymentView): PaymentResponseDto {
  return {
    id: attempt.id,
    method: attempt.method,
    status: attempt.status,
    amountHalalas: attempt.amount.halalas,
    nextAction,
    createdAt: attempt.createdAt,
  };
}
