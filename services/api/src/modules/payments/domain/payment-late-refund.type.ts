import type { Money } from '@common/money/money';

/** A payment's late-capture auto refund (`refunds`): the whole payment back to its card. */
export type PaymentLateRefund = Readonly<{
  id: string;
  paymentId: string;
  amount: Money;
  /** `pending` until the provider confirms it. */
  status: 'pending' | 'refunded';
  createdAt: Date;
}>;
