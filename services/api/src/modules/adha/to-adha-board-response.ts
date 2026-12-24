import { ADHA_ALMOST_FULL_PERCENT } from './adha-almost-full-percent.constants';
import type { AdhaBoardInput } from './adha-board-input.type';
import { adhaDayLabelOf } from './adha-day-label-of';
import { adhaFillOf } from './adha-fill-of';
import { adhaPhaseOf } from './adha-phase-of';
import { ADHA_UNSPECIFIED_MEAT_TYPE } from './adha-unspecified-meat-type.constants';
import type { AdhaBoardMeatTypeResponseDto } from './dto/adha-board-meat-type-response.dto';
import type { AdhaBoardResponseDto } from './dto/adha-board-response.dto';
import { toCalendarDate } from './to-calendar-date';
import { toTimeOfDay } from './to-time-of-day';

/**
 * The season's daily board (contract §5.1), the client computing nothing. `vendorCount`
 * is the participating vendors (1 with `vendorId`), a slot's or day's capacity the
 * season's × `vendorCount`; `booked` sums the slot bookings given (capacity − the
 * customer's remaining, QA P-6), `byMeatType` the orders' lines; percent and status by
 * `adhaFillOf`. A day lists each participating vendor and any other with bookings that
 * day (only `vendorId` when narrowed), by name.
 */
export function toAdhaBoardResponse(
  input: AdhaBoardInput,
): AdhaBoardResponseDto {
  const { season, vendorId } = input;
  const vendorCount =
    vendorId === null ? new Set(input.participatingVendorIds).size : 1;
  const eidDate = toCalendarDate(season.eidDate);
  const days = [...season.days]
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .map((day) => {
      const date = toCalendarDate(day.date);
      const slots = [...day.slots].sort(
        (a, b) => a.startMinute - b.startMinute,
      );
      const slotIds = new Set(slots.map((slot) => slot.id));
      const daySums = input.sums.filter((sum) => slotIds.has(sum.slotId));
      const dayBooked = input.booked.filter((booked) =>
        slotIds.has(booked.slotId),
      );
      const perVendor = slots.reduce((total, slot) => total + slot.capacity, 0);
      const vendorIds =
        vendorId === null
          ? [
              ...new Set([
                ...input.participatingVendorIds,
                ...daySums.map((sum) => sum.vendorId),
                ...dayBooked.map((booked) => booked.vendorId),
              ]),
            ]
          : [vendorId];
      return {
        date,
        ...adhaDayLabelOf(date, eidDate),
        ...adhaFillOf(carcassesOf(dayBooked), perVendor * vendorCount),
        slots: slots.map((slot) => {
          const slotSums = daySums.filter((sum) => sum.slotId === slot.id);
          return {
            id: slot.id,
            start: toTimeOfDay(slot.startMinute),
            end: toTimeOfDay(slot.endMinute),
            ...adhaFillOf(
              carcassesOf(
                dayBooked.filter((booked) => booked.slotId === slot.id),
              ),
              slot.capacity * vendorCount,
            ),
            byMeatType: byMeatType(slotSums, input.meatTypes),
          };
        }),
        vendors: vendorIds
          .map((id) => ({
            vendorId: id,
            name: input.vendorNames.get(id) ?? '',
            ...adhaFillOf(
              carcassesOf(dayBooked.filter((booked) => booked.vendorId === id)),
              perVendor,
            ),
          }))
          .sort(
            (a, b) =>
              a.name.localeCompare(b.name) ||
              a.vendorId.localeCompare(b.vendorId),
          ),
      };
    });
  return {
    hijriYear: season.hijriYear,
    phase: adhaPhaseOf(season, input.now),
    thresholds: { almostFullPercent: ADHA_ALMOST_FULL_PERCENT },
    vendorCount,
    days,
  };
}

function carcassesOf(booked: AdhaBoardInput['booked']): number {
  return booked.reduce((total, row) => total + row.carcasses, 0);
}

/** Carcasses by meat type, most first (then by id, the unspecified bucket last). */
function byMeatType(
  sums: AdhaBoardInput['sums'],
  meatTypes: AdhaBoardInput['meatTypes'],
): AdhaBoardMeatTypeResponseDto[] {
  const buckets = new Map<string | null, AdhaBoardMeatTypeResponseDto>();
  for (const sum of sums) {
    if (sum.carcasses === 0) continue;
    const meatType = meatTypes.get(sum.productId) ?? null;
    const key = meatType?.id ?? null;
    const bucket = buckets.get(key);
    buckets.set(key, {
      meatTypeId: key,
      name: { ...(meatType?.name ?? ADHA_UNSPECIFIED_MEAT_TYPE) },
      count: (bucket?.count ?? 0) + sum.carcasses,
    });
  }
  return [...buckets.values()].sort(
    (a, b) =>
      b.count - a.count ||
      (a.meatTypeId ?? '\uffff').localeCompare(b.meatTypeId ?? '\uffff'),
  );
}
