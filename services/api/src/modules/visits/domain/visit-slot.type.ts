/** One visit slot of a day: Riyadh minutes since midnight, and its seats (visitors). */
export type VisitSlot = Readonly<{
  startMinute: number;
  endMinute: number;
  capacity: number;
}>;
