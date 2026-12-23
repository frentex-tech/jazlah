/** A slot of a season day: Riyadh `HH:mm` times and its capacity in carcasses per vendor. */
export type AdhaCalendarSlot = Readonly<{
  id: string;
  start: string;
  end: string;
  capacity: number;
}>;
