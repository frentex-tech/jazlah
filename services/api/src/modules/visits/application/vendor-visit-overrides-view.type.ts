import type { VisitWeekSlots } from '../domain/visit-week-slots.type';
import type { DatedVisitOverrideView } from './dated-visit-override-view.type';
import type { WeekdayVisitOverrideView } from './weekday-visit-override-view.type';

/** A vendor's overrides and the admin template they change (§3.6). */
export type VendorVisitOverridesView = Readonly<{
  /** Sunday first. */
  weekdays: readonly WeekdayVisitOverrideView[];
  /** Today and later, soonest first. */
  dates: readonly DatedVisitOverrideView[];
  defaults: VisitWeekSlots;
}>;
