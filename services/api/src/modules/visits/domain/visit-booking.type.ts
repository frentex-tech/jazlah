import type { VisitBookingStatus } from './visit-booking-status.type';

/** A customer's visit booking (visits.md §2, §3.4), as stored. Days are Riyadh `yyyy-MM-dd`. */
export type VisitBooking = Readonly<{
  id: string;
  /** Shown `VS-<number>`; from 1001, never reused (§3.4 amendment). */
  number: number;
  userId: string;
  vendorId: string;
  date: string;
  /** Riyadh minutes since midnight. */
  startMinute: number;
  endMinute: number;
  startsAt: Date;
  endsAt: Date;
  visitors: number;
  status: VisitBookingStatus;
  /** Copied from the vendor when booked. */
  feeHalalas: number;
  feeCreditAvailable: boolean;
  /** Null until the fee is paid (free, or not paid yet). */
  feePaidWith: 'mada' | 'card' | 'wallet' | null;
  feePaidAt: Date | null;
  /** Set only while `pending_payment`. */
  paymentExpiresAt: Date | null;
  bookedAt: Date | null;
  checkedInAt: Date | null;
  completedAt: Date | null;
  cancelledAt: Date | null;
  noShowAt: Date | null;
  cancelledBy: 'customer' | 'vendor' | null;
  cancelReason: string | null;
  /** Set on `cancelled` and `expired`: the amount owed back (0 when none). */
  refundHalalas: number | null;
  refundStatus: 'pending' | 'refunded' | null;
  createdAt: Date;
}>;
