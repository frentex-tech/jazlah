import type { VisitBooking } from './visit-booking.type';

/** A new booking as it is stored; the rest starts empty. */
export type VisitBookingDraft = Pick<
  VisitBooking,
  | 'userId'
  | 'vendorId'
  | 'date'
  | 'startMinute'
  | 'endMinute'
  | 'startsAt'
  | 'endsAt'
  | 'visitors'
  | 'status'
  | 'feeHalalas'
  | 'feeCreditAvailable'
  | 'paymentExpiresAt'
  | 'createdAt'
>;
