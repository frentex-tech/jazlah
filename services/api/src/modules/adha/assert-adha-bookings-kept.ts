import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { AdhaSlotBooked } from '@modules/scheduling';
import type { AdhaSlotPlan } from './adha-slot-plan.type';

/**
 * Refuses a save that would lose a live booking (contract §2.2): a removed slot with one
 * (ADHA_SLOT_HAS_BOOKINGS), or a kept slot whose new capacity is below one vendor's
 * bookings (ADHA_CAPACITY_BELOW_BOOKED; equal is allowed).
 */
export function assertAdhaBookingsKept(
  plan: AdhaSlotPlan,
  booked: ReadonlyMap<string, AdhaSlotBooked>,
): void {
  for (const slot of plan.dropped) {
    const found = booked.get(slot.id);
    if (found !== undefined)
      throw new AppError(ErrorCode.ADHA_SLOT_HAS_BOOKINGS, {
        details: { date: slot.date, start: slot.start, booked: found.total },
      });
  }
  for (const slot of plan.kept) {
    const found = booked.get(slot.id);
    if (found !== undefined && slot.capacity < found.maxVendor)
      throw new AppError(ErrorCode.ADHA_CAPACITY_BELOW_BOOKED, {
        details: {
          date: slot.date,
          start: slot.start,
          capacity: slot.capacity,
          maxVendorBooked: found.maxVendor,
        },
      });
  }
}
