/** "Now" as the booking rules read it: the instant and the Riyadh days around it (`yyyy-MM-dd`). */
export type VisitBookingMoment = Readonly<{
  now: Date;
  today: string;
  yesterday: string;
}>;
