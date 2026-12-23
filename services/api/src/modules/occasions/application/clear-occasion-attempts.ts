import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { isPaymentUnderWay } from '../domain/is-payment-under-way';
import type { OccasionOrderPayment } from '../domain/occasion-order-payment.type';
import type { OccasionOrderState } from '../domain/occasion-order-state.type';
import type { OccasionPayments } from '../domain/ports/occasion-payments.port';

/**
 * Inside the transaction, under the order's and the request's locks, the attempts of
 * `parts` still `initiated` (contract §6.1, as an ordinary order's retry): one under
 * `windowMs` old is reused when it is `reuse` (the same part and method), else
 * PAYMENT_IN_PROGRESS (`details.paymentId`); an older one the provider was asked about
 * (`checked`) is cancelled so a new attempt can go ahead, one it could not be asked about
 * is PAYMENT_IN_PROGRESS. Answers the attempt to reuse, or null.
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
    if (isPaymentUnderWay(payment, now, windowMs)) {
      if (payment.part === reuse?.part && payment.method === reuse.method)
        return payment.id;
      throw new AppError(ErrorCode.PAYMENT_IN_PROGRESS, {
        details: { paymentId: payment.id },
      });
    }
    if (!checked.has(payment.id))
      throw new AppError(ErrorCode.PAYMENT_IN_PROGRESS, {
        details: { paymentId: payment.id },
      });
    await payments.cancelStale(payment.id);
  }
  return null;
}
