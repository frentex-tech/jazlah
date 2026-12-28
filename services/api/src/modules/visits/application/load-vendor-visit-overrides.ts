import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import { countKeptVisitBookings } from '../domain/count-kept-visit-bookings';
import type { VisitSchedule } from '../domain/ports/visit-schedule.port';
import type { VisitSeats } from '../domain/ports/visit-seats.port';
import { VISIT_SLOT_LIMITS } from '../domain/visit-slot-limits.constants';
import { VISIT_WEEKDAYS } from '../domain/visit-weekdays.constants';
import type { DatedVisitOverrideView } from './dated-visit-override-view.type';
import type { VendorVisitOverridesView } from './vendor-visit-overrides-view.type';
import type { WeekdayVisitOverrideView } from './weekday-visit-override-view.type';

/**
 * The vendor's overrides (§3.6): its weekday ones, its date ones from `today` on (no date
 * override lies beyond the largest horizon) with the bookings each keeps, and the template.
 */
export async function loadVendorVisitOverrides(
  schedule: Pick<VisitSchedule, 'settings' | 'overrides'>,
  seats: Pick<VisitSeats, 'activeBookings'>,
  vendorId: string,
  today: string,
): Promise<VendorVisitOverridesView> {
  const last = RiyadhCalendar.addDays(today, VISIT_SLOT_LIMITS.maxHorizonDays);
  const [settings, overrides, bookings] = await Promise.all([
    schedule.settings(),
    schedule.overrides(vendorId, today, last),
    seats.activeBookings(vendorId, today, last),
  ]);
  const weekdays: WeekdayVisitOverrideView[] = [];
  const dates: DatedVisitOverrideView[] = [];
  for (const override of overrides) {
    if (override.date === null)
      weekdays.push({
        weekday: override.weekday,
        closed: override.closed,
        slots: override.slots,
      });
    else
      dates.push({
        date: override.date,
        closed: override.closed,
        slots: override.slots,
        keptBookings: countKeptVisitBookings(
          override.date,
          override.slots,
          bookings,
        ),
      });
  }
  return {
    weekdays: weekdays.sort(
      (a, b) =>
        VISIT_WEEKDAYS.indexOf(a.weekday) - VISIT_WEEKDAYS.indexOf(b.weekday),
    ),
    dates: dates.sort((a, b) => (a.date < b.date ? -1 : 1)),
    defaults: settings.defaultSlots,
  };
}
