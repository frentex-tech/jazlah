import type { VendorVisitOverridesView } from '../application/vendor-visit-overrides-view.type';
import type { VendorVisitOverridesResponseDto } from './dto/vendor-visit-overrides-response.dto';
import { toVisitSlotResponse } from './to-visit-slot-response';
import { toVisitWeekSlotsResponse } from './to-visit-week-slots-response';

export function toVendorVisitOverridesResponse(
  view: VendorVisitOverridesView,
): VendorVisitOverridesResponseDto {
  return {
    weekdays: view.weekdays.map((override) => ({
      weekday: override.weekday,
      closed: override.closed,
      slots: override.slots.map(toVisitSlotResponse),
    })),
    dates: view.dates.map((override) => ({
      date: override.date,
      closed: override.closed,
      slots: override.slots.map(toVisitSlotResponse),
      keptBookings: override.keptBookings,
    })),
    defaults: toVisitWeekSlotsResponse(view.defaults),
  };
}
