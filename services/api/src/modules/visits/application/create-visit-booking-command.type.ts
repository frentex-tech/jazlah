/** A customer books a slot (visits.md §5.2 `POST /customer/visits`). */
export type CreateVisitBookingCommand = Readonly<{
  userId: string;
  idempotencyKey: string;
  vendorId: string;
  /** A Riyadh day, `yyyy-MM-dd`. */
  date: string;
  /** `HH:mm`. */
  start: string;
  visitors: number;
  /** Required when the vendor's fee is above 0; ignored when it is 0. */
  method?: 'mada' | 'card' | 'wallet' | 'applepay';
  channel?: 'app' | 'web';
  locale?: 'ar' | 'en';
}>;
