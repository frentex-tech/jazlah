import type {
  PaymentAttempt,
  PaymentEventRecord,
  PaymentLateRefund,
  PaymentOrderEvent,
  PaymentRepository,
} from '@modules/payments';

/** The payment repository in memory for the visit booking use case tests (unit tests only). */
export class InMemoryVisitPayments implements PaymentRepository {
  attempts: PaymentAttempt[] = [];
  events: PaymentEventRecord[] = [];
  /** Payment id → its refund's reason and provider reference (null while pending). */
  readonly refunds = new Map<
    string,
    { reason: string; providerRef: string | null }
  >();
  private nextId = 1;

  create(
    ...[payment]: Parameters<PaymentRepository['create']>
  ): Promise<PaymentAttempt> {
    const row: PaymentAttempt = {
      id: `payment-${this.nextId++}`,
      charityContributionId: null,
      status: 'initiated',
      providerRef: null,
      redirectUrl: null,
      ...payment,
    };
    this.attempts = [...this.attempts, row];
    return Promise.resolve(row);
  }

  find(id: string): Promise<PaymentAttempt | null> {
    return Promise.resolve(this.attempts.find((row) => row.id === id) ?? null);
  }

  /** Visit payments have no order. */
  latest(): Promise<PaymentAttempt | null> {
    return Promise.resolve(null);
  }

  listOfOrder(): Promise<PaymentAttempt[]> {
    return Promise.resolve([]);
  }

  capturedOfOrder(): Promise<PaymentAttempt[]> {
    return Promise.resolve([]);
  }

  orderEvents(): Promise<PaymentOrderEvent[]> {
    return Promise.resolve([]);
  }

  latestOfCharityContribution(): Promise<PaymentAttempt | null> {
    return Promise.resolve(null);
  }

  listOfReservedAnimal(animalId: string): Promise<PaymentAttempt[]> {
    return Promise.resolve(
      this.attempts
        .filter((row) => row.reservedAnimalId === animalId)
        .reverse(),
    );
  }

  listOfVisitBooking(bookingId: string): Promise<PaymentAttempt[]> {
    return Promise.resolve(
      this.attempts.filter((row) => row.visitBookingId === bookingId).reverse(),
    );
  }

  lockForWrite(id: string): Promise<PaymentAttempt | null> {
    return this.find(id);
  }

  storeIntent(
    id: string,
    providerRef: string,
    redirectUrl: string,
  ): Promise<void> {
    this.update(id, { providerRef, redirectUrl });
    return Promise.resolve();
  }

  move(
    payment: PaymentAttempt,
    status: PaymentAttempt['status'],
  ): Promise<void> {
    this.update(payment.id, { status });
    return Promise.resolve();
  }

  recordEvent(event: PaymentEventRecord): Promise<void> {
    this.events = [...this.events, event];
    return Promise.resolve();
  }

  startRefund(
    payment: PaymentAttempt,
    reason: 'late_capture' | 'visit_cancel' = 'late_capture',
  ): Promise<void> {
    if (!this.refunds.has(payment.id))
      this.refunds.set(payment.id, { reason, providerRef: null });
    return Promise.resolve();
  }

  hasPendingRefund(paymentId: string): Promise<boolean> {
    return Promise.resolve(this.refunds.get(paymentId)?.providerRef === null);
  }

  lateRefundOf(paymentId: string): Promise<PaymentLateRefund | null> {
    const payment = this.attempts.find((row) => row.id === paymentId);
    const refund = this.refunds.get(paymentId);
    if (refund === undefined || payment === undefined)
      return Promise.resolve(null);
    return Promise.resolve({
      id: `refund-${paymentId}`,
      paymentId,
      amount: payment.amount,
      status: refund.providerRef === null ? 'pending' : 'refunded',
      reason: refund.reason,
      createdAt: payment.createdAt,
    });
  }

  completeRefund(paymentId: string, providerRef: string): Promise<void> {
    const refund = this.refunds.get(paymentId);
    if (refund !== undefined)
      this.refunds.set(paymentId, { ...refund, providerRef });
    return Promise.resolve();
  }

  recordOrderRefundLedger(): Promise<void> {
    return Promise.resolve();
  }

  private update(id: string, changes: Partial<PaymentAttempt>): void {
    this.attempts = this.attempts.map((row) =>
      row.id === id ? { ...row, ...changes } : row,
    );
  }
}
