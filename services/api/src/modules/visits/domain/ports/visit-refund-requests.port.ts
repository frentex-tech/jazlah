export const VISIT_REFUND_REQUESTS = Symbol('VISIT_REFUND_REQUESTS');

/**
 * Card refunds of visit fees waiting for the provider (visits.md §4.2): one outbox
 * message `payments.visit-refund {paymentId}` per refund, written in the cancel's
 * transaction and completed once the provider refunded it.
 */
export interface VisitRefundRequests {
  request(paymentId: string, bookingId: string): Promise<void>;
  /** The pending messages, oldest first. */
  pending(): Promise<
    readonly Readonly<{ id: string; paymentId: string; bookingId: string }>[]
  >;
  complete(id: string): Promise<void>;
}
