import type { VisitSlot } from './visit-slot.type';
import type { VisitWeekday } from './visit-weekday.type';

/** The admin's default template: each weekday's slots; an empty list is closed. */
export type VisitWeekSlots = Readonly<
  Record<VisitWeekday, readonly VisitSlot[]>
>;
