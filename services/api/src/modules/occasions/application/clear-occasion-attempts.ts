import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { isPaymentUnderWay } from '../domain/is-payment-under-way';
import type { OccasionOrderPayment } from '../domain/occasion-order-payment.type';
import type { OccasionOrderState } from '../domain/occasion-order-state.type';
import type { OccasionPayments } from '../domain/ports/occasion-payments.port';

/**
 * Inside the transaction, under the order's and the request's locks, the attempts of
 * `parts` still `initiated` (contract §6.1): one the provider was asked about (`checked`,
 * so it is not paid) is cancelled whatever its age, so a new attempt goes ahead after the
 * customer left the provider's page (#959; a capture of it after that is late, refunded
 * whole). One it could not be asked about is reused under `windowMs` old when it is
 * `reuse` (the same part and method), else PAYMENT_IN_PROGRESS (`details.paymentId`).
 * Answers the attempt to reuse, or null.
 */
export async function clearOccasionAttempts(
  payments: Pick<OccasionPayments, 'cancelStale'>,
  order: OccasionOrderState,
  parts: readonly OccasionOrderPayment['part'][],
  checked: ReadonlySet<string>,
  now: Date,
  windowMs: number,
  reuse: Pick<OccasionOrderPayment, 'part' | 'method'> | null,
): Promise<string | null> {
  for (const payment of order.payments) {
    if (payment.status !== 'initiated' || !parts.includes(payment.part))
      continue;
    if (checked.has(payment.id)) {
      await payments.cancelStale(payment.id);
      continue;
    }
    if (
      isPaymentUnderWay(payment, now, windowMs) &&
      payment.part === reuse?.part &&
      payment.method === reuse.method
    )
      return payment.id;
    throw new AppError(ErrorCode.PAYMENT_IN_PROGRESS, {
      details: { paymentId: payment.id },
    });
  }
  return null;
}
