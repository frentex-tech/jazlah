import type { Money } from '@common/money/money';
import type { PayoutStatus } from './payout-status.type';

/** A store's weekly payout. Days are Riyadh `yyyy-MM-dd`. */
export type Payout = Readonly<{
  id: string;
  /** Shown as `P-0001`. */
  number: string;
  vendorId: string;
  amount: Money;
  status: PayoutStatus;
  periodStart: string;
  periodEnd: string;
  scheduledFor: string;
  /** Null until paid. */
  transferRef: string | null;
  paidAt: Date | null;
  paidById: string | null;
  createdAt: Date;
}>;
