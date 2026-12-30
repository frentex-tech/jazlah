import type {
  PaymentAttempt,
  PaymentEventRecord,
  PaymentLateRefund,
  PaymentRepository,
} from '@modules/payments';

type Used = Pick<
  PaymentRepository,
  | 'create'
  | 'find'
  | 'listOfReservedAnimal'
  | 'lockForWrite'
  | 'storeIntent'
  | 'move'
  | 'recordEvent'
  | 'startRefund'
  | 'hasPendingRefund'
  | 'lateRefundOf'
  | 'completeRefund'
>;

/** The payments an animal's deposit uses, in memory (unit tests only); refunds keep their reason. */
export class InMemoryAnimalPayments implements Used {
  attempts: PaymentAttempt[] = [];
  moves: { id: string; to: PaymentAttempt['status'] }[] = [];
  events: PaymentEventRecord[] = [];
  refunds = new Map<string, { reason: string; providerRef: string | null }>();
  private nextId = 1;

  create(payment: Parameters<Used['create']>[0]): Promise<PaymentAttempt> {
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

  startRefund(payment: PaymentAttempt, reason = 'late_capture'): Promise<void> {
    if (this.refunds.has(payment.id)) {
      return Promise.reject(new Error('refunds_payment_id_key'));
    }
    this.refunds.set(payment.id, { reason, providerRef: null });
    return Promise.resolve();
  }

  hasPendingRefund(paymentId: string): Promise<boolean> {
    return Promise.resolve(this.refunds.get(paymentId)?.providerRef === null);
  }

  lateRefundOf(paymentId: string): Promise<PaymentLateRefund | null> {
    const refund = this.refunds.get(paymentId);
    const payment = this.attempts.find((row) => row.id === paymentId);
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

  private update(id: string, changes: Partial<PaymentAttempt>): void {
    this.attempts = this.attempts.map((row) =>
      row.id === id ? { ...row, ...changes } : row,
    );
  }
}
