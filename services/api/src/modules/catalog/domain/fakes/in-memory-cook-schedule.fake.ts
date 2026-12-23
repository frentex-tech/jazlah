import type { CookingDay } from '../cooking-day.type';
import type { CookSchedule } from '../ports/cook-schedule.port';

/** The cooking day a test sets in `day` (by default: tomorrow from 16:00, cut-off 18:00). */
export class InMemoryCookSchedule implements CookSchedule {
  day: CookingDay = {
    earliestDate: '2026-12-24',
    windowStart: '16:00',
    sameDayCutoff: '18:00',
  };

  cookingDay(): Promise<CookingDay> {
    return Promise.resolve(this.day);
  }
}
