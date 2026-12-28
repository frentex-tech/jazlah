import type { PaymentResponseDto } from '@modules/payments';
import type { VisitPaymentView } from '../application/visit-payment-view.type';

/** A booking's latest online attempt in the shared payment shape. */
export function toVisitBookingPaymentResponse(
  payment: VisitPaymentView | null,
): PaymentResponseDto | null {
  return payment === null
    ? null
    : {
        id: payment.attempt.id,
        method: payment.attempt.method,
        status: payment.attempt.status,
        amountHalalas: payment.attempt.amount.halalas,
        nextAction: payment.nextAction,
        createdAt: payment.attempt.createdAt,
      };
}
