import type { VisitBooking } from './visit-booking.type';

/** The fields a transition writes (visits.md §2); the identity and the slot never change. */
export type VisitBookingChange = Partial<
  Pick<
    VisitBooking,
    | 'status'
    | 'feePaidWith'
    | 'feePaidAt'
    | 'paymentExpiresAt'
    | 'bookedAt'
    | 'checkedInAt'
    | 'completedAt'
    | 'cancelledAt'
    | 'noShowAt'
    | 'cancelledBy'
    | 'cancelReason'
    | 'refundHalalas'
    | 'refundStatus'
  >
>;
