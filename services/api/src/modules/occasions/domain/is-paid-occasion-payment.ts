import type { OccasionOrderPayment } from './occasion-order-payment.type';

/** The payment counts as paid: captured (or since refunded through the order's refunds), not captured late. */
export function isPaidOccasionPayment(
  payment: Pick<OccasionOrderPayment, 'status' | 'late'>,
): boolean {
  return (
    !payment.late &&
    (payment.status === 'captured' || payment.status === 'refunded')
  );
}
