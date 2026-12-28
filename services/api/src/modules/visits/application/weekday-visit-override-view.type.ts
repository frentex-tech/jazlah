import type { VisitSlot } from '../domain/visit-slot.type';
import type { VisitWeekday } from '../domain/visit-weekday.type';

/** A weekday override as the vendor sees it (§3.6). */
export type WeekdayVisitOverrideView = Readonly<{
  weekday: VisitWeekday;
  closed: boolean;
  slots: readonly VisitSlot[];
}>;
