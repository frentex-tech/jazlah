import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import type { AdhaCalendarDay } from './adha-calendar-day.type';
import type { AdhaDayRules } from './adha-day-rules.type';
import { adhaLineRefusalsOf } from './adha-line-refusals-of';
import type { CheckoutDay } from './checkout-day.type';
import type { CheckoutSlot } from './checkout-slot.type';

/**
 * One season day for an Adha cart (#131, adha contract §4.3). Each slot's `remaining` is
 * its capacity less what the vendor booked, never below 0, and it is available when that
 * covers the cart's carcasses (at least one). The first reason that applies:
 *
 * - PAST_CUTOFF: before today + `cutoffs.adha` lead days (one more after its time, as on
 *   ordinary days), or, for a booking, today past `lastBookingDate`;
 * - CUT_NOT_ALLOWED: a line's cut is not in the day's `allowedCutIds`;
 * - COOKING_NOT_ALLOWED: a cooked line on a day without cooking;
 * - FULL: no slot is available.
 *
 * An available day's window runs from its first slot's start to its last slot's end.
 * The day's methods are the caller's (`computeAdhaCheckoutDays` leaves the others out).
 */
export function adhaCheckoutDayOf(
  day: AdhaCalendarDay,
  rules: AdhaDayRules,
): CheckoutDay {
  const need = Math.max(rules.demand.carcasses, 1);
  const slots: CheckoutSlot[] = day.slots.map((slot) => {
    const remaining = Math.max(
      0,
      slot.capacity - (rules.booked.get(slot.id) ?? 0),
    );
    return {
      id: slot.id,
      start: slot.start,
      end: slot.end,
      capacity: slot.capacity,
      remaining,
      isAvailable: remaining >= need,
    };
  });
  const refusals = adhaLineRefusalsOf(day, rules.demand.lines);
  const reason = isPastCutoff(day, rules)
    ? 'PAST_CUTOFF'
    : refusals.cutLineIds.length > 0
      ? 'CUT_NOT_ALLOWED'
      : refusals.cookedLineIds.length > 0
        ? 'COOKING_NOT_ALLOWED'
        : slots.some((slot) => slot.isAvailable)
          ? null
          : 'FULL';
  const first = slots[0];
  // `HH:mm` sorts as time does.
  const lastEnd = slots
    .map((slot) => slot.end)
    .sort()
    .at(-1);
  return {
    date: day.date,
    isAvailable: reason === null,
    reason,
    window:
      reason === null && first !== undefined && lastEnd !== undefined
        ? { start: first.start, end: lastEnd }
        : null,
    label: { ...day.label },
    hijriDay: day.hijriDay,
    slots,
  };
}

function isPastCutoff(day: AdhaCalendarDay, rules: AdhaDayRules): boolean {
  if (
    !rules.demand.rescheduling &&
    rules.today > rules.season.lastBookingDate
  ) {
    return true;
  }
  const late =
    rules.cutoff.time !== null &&
    rules.minuteOfDay > RiyadhCalendar.minutesOf(rules.cutoff.time);
  const earliest = RiyadhCalendar.addDays(
    rules.today,
    rules.cutoff.leadDays + (late ? 1 : 0),
  );
  return day.date < earliest;
}
