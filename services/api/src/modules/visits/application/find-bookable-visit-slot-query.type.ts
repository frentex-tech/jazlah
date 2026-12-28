/** Which slot a booking asks for: a vendor, a Riyadh day (`yyyy-MM-dd`) and a start (`HH:mm`). */
export type FindBookableVisitSlotQuery = Readonly<{
  vendorId: string;
  date: string;
  start: string;
}>;
