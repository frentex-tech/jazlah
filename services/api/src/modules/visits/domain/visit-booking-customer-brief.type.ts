/** The customer of a booking as the vendor sees them (visits.md §3.4 vendor view). */
export type VisitBookingCustomerBrief = Readonly<{
  id: string;
  /** Null if the customer never set one. */
  name: string | null;
  /** E.164; null once the account is deleted. */
  phone: string | null;
}>;
