/** What a vendor has booked on one day, and the day's own limits (null: the vendor's daily limit, else the default). */
export type DayBooking = Readonly<{
  ordersBooked: number;
  carcassesBooked: number;
  ordersLimit: number | null;
  carcassesLimit: number | null;
  /** The vendor's own word on the day: true closed, false open; null: its week decides. */
  isClosedByVendor: boolean | null;
}>;
