import type { OccasionOrderPayment } from './occasion-order-payment.type';

/** The payment is `initiated` and younger than `windowMs` at `now`. */
export function isPaymentUnderWay(
  payment: Pick<OccasionOrderPayment, 'status' | 'createdAt'>,
  now: Date,
  windowMs: number,
): boolean {
  return (
    payment.status === 'initiated' &&
    now.getTime() - payment.createdAt.getTime() < windowMs
  );
}
