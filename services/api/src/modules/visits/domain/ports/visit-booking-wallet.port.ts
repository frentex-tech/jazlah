export const VISIT_BOOKING_WALLET = Symbol('VISIT_BOOKING_WALLET');

/** A visit fee from and back to the customer's wallet (visits.md D8): the whole fee, once per booking. */
export interface VisitBookingWallet {
  /** Whether the `wallet` flag is on. */
  isEnabled(): Promise<boolean>;
  /** One `visit_payment` movement keyed by the booking, in the caller's transaction; WALLET_INSUFFICIENT beyond the balance. */
  take(userId: string, bookingId: string, halalas: number): Promise<void>;
  /** One `visit_refund` movement keyed by the booking, in the caller's transaction. */
  giveBack(userId: string, bookingId: string, halalas: number): Promise<void>;
}
