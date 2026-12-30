import type { Money } from '@common/money/money';

/** A payment's full refund (`refunds`): the whole payment back to its card, a late capture's or another. */
export type PaymentLateRefund = Readonly<{
  id: string;
  paymentId: string;
  amount: Money;
  /** `pending` until the provider confirms it. */
  status: 'pending' | 'refunded';
  /** Why it was opened: `late_capture`, `visit_cancel`, `animal_deposit_refund`. */
  reason: string;
  createdAt: Date;
}>;
