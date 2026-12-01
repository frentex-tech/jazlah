import type { PaymentAttempt } from './payment-attempt.type';

type Status = PaymentAttempt['status'];

/** A provider can capture a session after the attempt was closed locally. */
export function canMovePayment(from: Status, to: Status): boolean {
  switch (from) {
    case 'initiated':
      return to === 'captured' || to === 'failed' || to === 'cancelled';
    case 'cancelled':
    case 'failed':
      return to === 'captured';
    case 'captured':
      return to === 'refunded';
    case 'refunded':
      return false;
  }
}
