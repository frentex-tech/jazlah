import type { Money } from '@common/money/money';
import type { PaymentAttempt } from '../payment-attempt.type';
import type { PaymentLateRefund } from '../payment-late-refund.type';
import type { PaymentEventRecord } from '../payment-event-record.type';
import type { PaymentOrderEvent } from '../payment-order-event.type';

export const PAYMENT_REPOSITORY = Symbol('PAYMENT_REPOSITORY');

export interface PaymentRepository {
  /** An order's payment (`orderId`), or a Sahm Al-Khair contribution's, a visit fee's or a reserved animal's deposit (`orderId` null, `charityContributionId`, `visitBookingId` or `reservedAnimalId` set). */
  create(
    payment: Pick<
      PaymentAttempt,
      'orderId' | 'provider' | 'method' | 'amount' | 'createdAt' | 'webLocale'
    > &
      Partial<
        Pick<
          PaymentAttempt,
          | 'charityContributionId'
          | 'occasionPart'
          | 'reservedAnimalId'
          | 'visitBookingId'
        >
      >,
    idempotencyKey: string,
  ): Promise<PaymentAttempt>;
  find(id: string): Promise<PaymentAttempt | null>;
  latest(orderId: string): Promise<PaymentAttempt | null>;
  /** Every payment of the order, newest first (an occasion order has one per part and attempt). */
  listOfOrder(orderId: string): Promise<PaymentAttempt[]>;
  /** The order's captured payments, newest first: what a card refund is split over (contract §6.4). */
  capturedOfOrder(orderId: string): Promise<PaymentAttempt[]>;
  /**
   * Every capture, failure and late-capture auto refund of the order's payments, oldest first:
   * its timeline. Order refunds' ledger entries are left out (they show from `order_refunds`).
   */
  orderEvents(orderId: string): Promise<PaymentOrderEvent[]>;
  /** The newest payment of a Sahm Al-Khair contribution; null for none. */
  latestOfCharityContribution(
    contributionId: string,
  ): Promise<PaymentAttempt | null>;
  /** Every deposit payment of a reserved animal, newest first. */
  listOfReservedAnimal(animalId: string): Promise<PaymentAttempt[]>;
  /** Every payment of a visit booking, newest first (visits.md D10). */
  listOfVisitBooking(bookingId: string): Promise<PaymentAttempt[]>;
  lockForWrite(id: string): Promise<PaymentAttempt | null>;
  storeIntent(
    id: string,
    providerRef: string,
    redirectUrl: string,
  ): Promise<void>;
  move(
    payment: PaymentAttempt,
    status: PaymentAttempt['status'],
  ): Promise<void>;
  recordEvent(event: PaymentEventRecord): Promise<void>;
  /** Opens the payment's one full refund (`refunds`, pending): a late capture's, a cancelled visit's (visits.md §4.2) or a cancelled reserved animal's deposit (animals.md §6). */
  startRefund(
    payment: PaymentAttempt,
    reason?: 'late_capture' | 'visit_cancel' | 'animal_deposit_refund',
  ): Promise<void>;
  hasPendingRefund(paymentId: string): Promise<boolean>;
  /** Pending late-capture refunds of order and charity payments (never visit or animal), oldest first. */
  listPendingLateRefunds(
    createdBefore: Date,
    limit: number,
    excludePaymentIds?: readonly string[],
  ): Promise<PaymentAttempt[]>;
  /** Recently cancelled order payment attempts that have a provider reference, oldest updated first. */
  listRecentlyCancelledOrderPayments(
    updatedSince: Date,
    limit: number,
    excludePaymentIds?: readonly string[],
  ): Promise<PaymentAttempt[]>;
  /** The payment's late-capture auto refund; null for none. */
  lateRefundOf(paymentId: string): Promise<PaymentLateRefund | null>;
  completeRefund(paymentId: string, providerRef: string): Promise<void>;
  /** Append an idempotent `refund` ledger entry for a succeeded `order_refunds` card refund (#746). */
  recordOrderRefundLedger(
    paymentId: string,
    orderRefundId: string,
    amount: Money,
  ): Promise<void>;
}
