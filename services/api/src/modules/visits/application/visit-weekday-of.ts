import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import type { VisitWeekday } from '../domain/visit-weekday.type';
import { VISIT_WEEKDAYS } from '../domain/visit-weekdays.constants';

/** The weekday a Riyadh day (`yyyy-MM-dd`) falls on. */
export function visitWeekdayOf(date: string): VisitWeekday {
  return VISIT_WEEKDAYS[RiyadhCalendar.dayOfWeek(date)] ?? 'sun';
}
