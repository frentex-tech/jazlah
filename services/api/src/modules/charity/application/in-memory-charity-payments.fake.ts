import type {
  PaymentOrderEvent,
  PaymentAttempt,
  PaymentEventRecord,
  PaymentLateRefund,
  PaymentRepository,
} from '@modules/payments';

/** The payment repository in memory for the charity use case tests (unit tests only). */
export class InMemoryCharityPayments implements PaymentRepository {
  attempts: PaymentAttempt[] = [];
  moves: { id: string; to: PaymentAttempt['status'] }[] = [];
  events: PaymentEventRecord[] = [];
  refunds = new Map<string, string | null>();
  private nextId = 1;

  create(
    payment: Parameters<PaymentRepository['create']>[0],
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

  /** Charity payments have no order. */
  orderEvents(): Promise<PaymentOrderEvent[]> {
    return Promise.resolve([]);
  }

  latest(orderId: string): Promise<PaymentAttempt | null> {
    return Promise.resolve(
      this.attempts.filter((row) => row.orderId === orderId).at(-1) ?? null,
    );
  }

  /** Charity payments have no order. */
  listOfOrder(): Promise<PaymentAttempt[]> {
    return Promise.resolve([]);
  }

  /** Charity payments are not visit fees. */
  listOfVisitBooking(): Promise<PaymentAttempt[]> {
    return Promise.resolve([]);
  }

  /** Charity payments have no order. */
  capturedOfOrder(): Promise<PaymentAttempt[]> {
    return Promise.resolve([]);
  }

  latestOfCharityContribution(
    contributionId: string,
  ): Promise<PaymentAttempt | null> {
    return Promise.resolve(
      this.attempts
        .filter((row) => row.charityContributionId === contributionId)
        .at(-1) ?? null,
    );
  }

  listOfReservedAnimal(animalId: string): Promise<PaymentAttempt[]> {
    return Promise.resolve(
      this.attempts
        .filter((row) => row.reservedAnimalId === animalId)
        .reverse(),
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
    this.moves.push({ id: payment.id, to: status });
    this.update(payment.id, { status });
    return Promise.resolve();
  }

  recordEvent(event: PaymentEventRecord): Promise<void> {
    this.events.push(event);
    return Promise.resolve();
  }

  startRefund(payment: PaymentAttempt): Promise<void> {
    this.refunds.set(payment.id, null);
    return Promise.resolve();
  }

  hasPendingRefund(paymentId: string): Promise<boolean> {
    return Promise.resolve(
      this.refunds.has(paymentId) && this.refunds.get(paymentId) === null,
    );
  }

  lateRefundOf(paymentId: string): Promise<PaymentLateRefund | null> {
    const payment = this.attempts.find((row) => row.id === paymentId);
    if (!this.refunds.has(paymentId) || payment === undefined)
      return Promise.resolve(null);
    return Promise.resolve({
      id: `refund-${paymentId}`,
      paymentId,
      amount: payment.amount,
      status: this.refunds.get(paymentId) === null ? 'pending' : 'refunded',
      reason: 'late_capture',
      createdAt: payment.createdAt,
    });
  }

  completeRefund(paymentId: string, providerRef: string): Promise<void> {
    this.refunds.set(paymentId, providerRef);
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
