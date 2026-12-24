import { ADHA_CUT_UNAVAILABLE_REASON } from './adha-cut-unavailable-reason.constants';
import { adhaDayLabelOf } from './adha-day-label-of';
import { adhaPhaseOf } from './adha-phase-of';
import type { AdhaVendorDaysInput } from './adha-vendor-days-input.type';
import type { PublicAdhaVendorDaysResponseDto } from './dto/public-adha-vendor-days-response.dto';
import { toCalendarDate } from './to-calendar-date';
import { toTimeOfDay } from './to-time-of-day';

/**
 * One vendor's season days (contract §3.2). A slot's `remaining` is scheduling's
 * (capacity − booked, never below 0) and it is available while above 0; a day sums its
 * slots and is available only with the phase open and scheduling finding a slot (not
 * past `cutoffs.adha` or `lastBookingDate`, not full). A day scheduling did not decide
 * (no method of its own) is shown unavailable with nothing left. Each cut is available
 * when the day's `allowedCutIds` hold it.
 */
export function toAdhaVendorDaysResponse(
  input: AdhaVendorDaysInput,
): PublicAdhaVendorDaysResponseDto {
  const { season } = input;
  const phase = adhaPhaseOf(season, input.now);
  const eidDate = toCalendarDate(season.eidDate);
  return {
    vendorId: input.vendorId,
    phase,
    days: [...season.days]
      .sort((a, b) => a.date.getTime() - b.date.getTime())
      .map((day) => {
        const date = toCalendarDate(day.date);
        const scheduled = input.scheduled.get(date);
        const remainingOf = new Map(
          (scheduled?.slots ?? []).map((slot) => [slot.id, slot.remaining]),
        );
        const slots = [...day.slots]
          .sort((a, b) => a.startMinute - b.startMinute)
          .map((slot) => {
            const remaining = Math.max(0, remainingOf.get(slot.id) ?? 0);
            return {
              id: slot.id,
              start: toTimeOfDay(slot.startMinute),
              end: toTimeOfDay(slot.endMinute),
              capacity: slot.capacity,
              remaining,
              isAvailable: remaining > 0,
            };
          });
        const remaining = slots.reduce((sum, slot) => sum + slot.remaining, 0);
        return {
          date,
          ...adhaDayLabelOf(date, eidDate),
          methods: day.methods,
          cookingAllowed: day.cookingAllowed,
          capacity: slots.reduce((sum, slot) => sum + slot.capacity, 0),
          remaining,
          isAvailable:
            phase !== 'closed' && scheduled?.reason === null && remaining > 0,
          slots,
          cuts: input.cuts.map((cut) => {
            const available = day.allowedCutIds.includes(cut.id);
            return {
              cutId: cut.id,
              name: { ...cut.name },
              available,
              unavailableReason: available
                ? null
                : { ...ADHA_CUT_UNAVAILABLE_REASON },
            };
          }),
        };
      }),
  };
}
