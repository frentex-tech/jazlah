import type { LocalizedText } from '@common/i18n/localized-text.type';
import type { CalendarDate } from '@common/time/calendar-date.type';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import { ADHA_DAY_LABELS } from './adha-day-labels.constants';

/**
 * A season day's name and Hijri day from its offset to `eidDate` (0 to 3, which the save
 * enforces); throws RangeError outside them, as no saved day can be.
 */
export function adhaDayLabelOf(
  date: CalendarDate,
  eidDate: CalendarDate,
): Readonly<{ label: LocalizedText; hijriDay: number }> {
  const offset = RiyadhCalendar.daysBetween(eidDate, date);
  if (offset < 0 || offset >= ADHA_DAY_LABELS.length) {
    throw new RangeError(`${date} is not a day of the Eid of ${eidDate}`);
  }
  const entry = ADHA_DAY_LABELS[offset];
  return { label: { ...entry.label }, hijriDay: entry.hijriDay };
}
