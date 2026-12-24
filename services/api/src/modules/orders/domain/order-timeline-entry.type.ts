import type { Money } from '@common/money/money';
import type { OrderTimelineKind } from './order-timeline-kind.type';

/**
 * One thing that happened to an order, for the admin's timeline (ADM-DSH-2). `detail` is
 * what the label names: the status moved to, the payment method, the refund's
 * destination, the courier's name, a reschedule's new date (`yyyy-MM-dd`), the
 * complaint's number, the cooking kitchen's name or the meat driver's name (null when nothing).
 */
export type OrderTimelineEntry = Readonly<{
  at: Date;
  kind: OrderTimelineKind;
  detail: string | null;
  /** The detail in English when it has its own (a kitchen's English name); `detail` otherwise. */
  detailEn?: string;
  /** A refund's status now (`pending`, `succeeded`, `failed`); null otherwise. */
  state: string | null;
  /** Payments, wallet moves and refunds; null otherwise. */
  amount: Money | null;
  /** Who did it, when known: a user id. */
  actorId: string | null;
  /** Their name, when it is known without a lookup (the customer, the store). */
  actorName: string | null;
  /** A payment line of an occasion order: the part it pays (the values of payments' `PAYMENT_OCCASION_PARTS`); absent otherwise. */
  occasionPart?: 'deposit' | 'balance' | 'full';
}>;
