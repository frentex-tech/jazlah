import { RiyadhCalendar } from '@common/time/riyadh-calendar';

/** The instant `minute` (since Riyadh midnight) of the Riyadh day `date` is. */
export function visitSlotStartsAt(date: string, minute: number): Date {
  return new Date(RiyadhCalendar.startOf(date).getTime() + minute * 60_000);
}
