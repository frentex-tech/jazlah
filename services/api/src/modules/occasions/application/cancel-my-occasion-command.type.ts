/** The customer's cancel of a request (contract §5.1), with its `Idempotency-Key`. */
export type CancelMyOccasionCommand = Readonly<{
  userId: string;
  requestId: string;
  idempotencyKey: string;
  reason: string | null;
  /**
   * Where a refund goes (`card` by default). Kept in the idempotency fingerprint; #121
   * cancels only requests with nothing paid, so nothing is refunded yet (#122).
   */
  refundTo: 'card' | 'wallet' | null;
}>;
