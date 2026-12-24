import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { CalendarDate } from '@common/time/calendar-date.type';
import { adhaCheckoutDayOf } from './adha-checkout-day-of';
import type { AdhaDayRules } from './adha-day-rules.type';
import { adhaLineRefusalsOf } from './adha-line-refusals-of';
import type { CheckoutDay } from './checkout-day.type';

/**
 * Whether an Adha cart or order may take `slotId` on `date` (#131, adha contract §4.4);
 * answers the day with the slot's window. Refused, in this order:
 *
 * - DAY_NOT_AVAILABLE `NOT_SEASON_DAY` (no season, or not one of its days);
 * - FULFILMENT_NOT_SUPPORTED (the day's methods exclude the method);
 * - DAY_NOT_AVAILABLE `PAST_CUTOFF`;
 * - ADHA_CUT_NOT_ALLOWED `{ date, lineIds, allowedCutIds }`, ADHA_COOKING_NOT_ALLOWED
 *   `{ date, lineIds }`;
 * - ADHA_SLOT_REQUIRED `missing` (no slot) or `notOnDate` (not a slot of that day);
 * - DAY_FULL `{ slotId, remaining }` (fewer left than the carcasses).
 */
export function assertAdhaSlotAvailable(
  rules: AdhaDayRules | null,
  date: CalendarDate,
  slotId: string | null,
): CheckoutDay {
  const day = rules?.season.days.find((candidate) => candidate.date === date);
  if (rules === null || day === undefined) {
    throw new AppError(ErrorCode.DAY_NOT_AVAILABLE, {
      details: { reason: 'NOT_SEASON_DAY' },
    });
  }
  if (day.methods !== 'both' && day.methods !== rules.method) {
    throw new AppError(ErrorCode.FULFILMENT_NOT_SUPPORTED);
  }
  const checked = adhaCheckoutDayOf(day, rules);
  if (checked.reason === 'PAST_CUTOFF') {
    throw new AppError(ErrorCode.DAY_NOT_AVAILABLE, {
      details: { reason: checked.reason },
    });
  }
  const refusals = adhaLineRefusalsOf(day, rules.demand.lines);
  if (refusals.cutLineIds.length > 0) {
    throw new AppError(ErrorCode.ADHA_CUT_NOT_ALLOWED, {
      details: {
        date,
        lineIds: refusals.cutLineIds,
        allowedCutIds: [...day.allowedCutIds],
      },
    });
  }
  if (refusals.cookedLineIds.length > 0) {
    throw new AppError(ErrorCode.ADHA_COOKING_NOT_ALLOWED, {
      details: { date, lineIds: refusals.cookedLineIds },
    });
  }
  if (slotId === null) {
    throw new AppError(ErrorCode.ADHA_SLOT_REQUIRED, {
      details: { reason: 'missing' },
    });
  }
  const slot = checked.slots?.find((candidate) => candidate.id === slotId);
  if (slot === undefined) {
    throw new AppError(ErrorCode.ADHA_SLOT_REQUIRED, {
      details: { reason: 'notOnDate' },
    });
  }
  if (!slot.isAvailable) {
    throw new AppError(ErrorCode.DAY_FULL, {
      details: { slotId, remaining: slot.remaining },
    });
  }
  return {
    ...checked,
    isAvailable: true,
    reason: null,
    window: { start: slot.start, end: slot.end },
  };
}
