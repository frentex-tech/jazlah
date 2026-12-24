/** The customer's cancel of a request (contract §5.1), with its `Idempotency-Key`. */
export type CancelMyOccasionCommand = Readonly<{
  userId: string;
  requestId: string;
  idempotencyKey: string;
  reason: string | null;
  /** Where a refund goes once something is paid (`card` by default); kept in the idempotency fingerprint. */
  refundTo: 'card' | 'wallet' | null;
}>;
