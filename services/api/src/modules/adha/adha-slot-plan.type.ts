import type { CalendarDate } from '@common/time/calendar-date.type';

/** A saved slot named by its identity, the day and start. */
type PlannedSlot = Readonly<{
  id: string;
  date: CalendarDate;
  start: string;
  capacity: number;
}>;

/**
 * What a season save does to the saved slots: those it keeps (same day and start, with
 * the capacity sent) and those it removes (left out, or their day left out).
 */
export type AdhaSlotPlan = Readonly<{
  kept: readonly PlannedSlot[];
  dropped: readonly PlannedSlot[];
}>;
