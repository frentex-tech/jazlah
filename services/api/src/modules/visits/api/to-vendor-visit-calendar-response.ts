import type { VisitCalendarDayView } from '../application/visit-calendar-day-view.type';
import type { VendorVisitCalendarResponseDto } from './dto/vendor-visit-calendar-response.dto';
import { toVisitSlotResponse } from './to-visit-slot-response';

export function toVendorVisitCalendarResponse(
  days: readonly VisitCalendarDayView[],
): VendorVisitCalendarResponseDto {
  return {
    days: days.map((day) => ({
      date: day.date,
      source: day.source,
      closed: day.closed,
      slots: day.slots.map(({ slot, booked, remaining }) => ({
        ...toVisitSlotResponse(slot),
        booked,
        remaining,
      })),
      keptBookings: day.keptBookings,
      bookings: day.bookings,
    })),
  };
}
