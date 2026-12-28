/** Seats taken at one vendor slot (`visit_slot_loads`): per (date, start), D4. */
export type VisitSlotLoad = Readonly<{
  date: string;
  startMinute: number;
  visitorsBooked: number;
}>;
