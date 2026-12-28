import type { VisitRefundRequests } from '../ports/visit-refund-requests.port';

/** VisitRefundRequests in memory, for unit tests: one message per payment, like the outbox key. */
export class InMemoryVisitRefundRequests implements VisitRefundRequests {
  rows: { id: string; paymentId: string; bookingId: string; done: boolean }[] =
    [];

  request(paymentId: string, bookingId: string): Promise<void> {
    if (!this.rows.some((row) => row.paymentId === paymentId))
      this.rows = [
        ...this.rows,
        { id: `refund-msg-${paymentId}`, paymentId, bookingId, done: false },
      ];
    return Promise.resolve();
  }

  pending(): Promise<{ id: string; paymentId: string; bookingId: string }[]> {
    return Promise.resolve(
      this.rows
        .filter((row) => !row.done)
        .map(({ id, paymentId, bookingId }) => ({ id, paymentId, bookingId })),
    );
  }

  complete(id: string): Promise<void> {
    this.rows = this.rows.map((row) =>
      row.id === id ? { ...row, done: true } : row,
    );
    return Promise.resolve();
  }
}
