/** A vendor's active bookings (D9) at one (date, start), and how many of them reached `booked`. */
export type VisitActiveBookings = Readonly<{
  date: string;
  startMinute: number;
  active: number;
  reachedBooked: number;
}>;
