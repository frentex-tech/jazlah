import type { PublicVisitSlotsView } from '../application/public-visit-slots-view.type';
import type { PublicVisitSlotsResponseDto } from './dto/public-visit-slots-response.dto';
import { toVisitSlotResponse } from './to-visit-slot-response';

export function toPublicVisitSlotsResponse(
  view: PublicVisitSlotsView,
): PublicVisitSlotsResponseDto {
  return {
    vendorId: view.vendor.vendorId,
    visitFeeHalalas: view.vendor.visitFeeHalalas,
    feeCreditAvailable: view.vendor.feeCreditAvailable,
    maxVisitorsPerBooking: view.maxVisitorsPerBooking,
    days: view.days.map((day) => ({
      date: day.date,
      closed: day.closed,
      slots: day.slots.map(({ slot, remaining }) => ({
        ...toVisitSlotResponse(slot),
        remaining,
        available: remaining > 0,
      })),
    })),
  };
}
