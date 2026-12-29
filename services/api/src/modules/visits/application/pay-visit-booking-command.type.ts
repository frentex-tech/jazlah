/** A customer pays a pending booking again (visits.md §5.2 `POST /customer/visits/:id/pay`). */
export type PayVisitBookingCommand = Readonly<{
  userId: string;
  bookingId: string;
  idempotencyKey: string;
  method: 'mada' | 'card' | 'wallet' | 'applepay';
  channel?: 'app' | 'web';
  locale?: 'ar' | 'en';
}>;
