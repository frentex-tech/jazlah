import type { VisitWeekday } from './visit-weekday.type';

/** One value per weekday, Sunday first: `mapVisitWeek((day) => week[day].length)`. */
export function mapVisitWeek<T>(
  each: (weekday: VisitWeekday) => T,
): Record<VisitWeekday, T> {
  return {
    sun: each('sun'),
    mon: each('mon'),
    tue: each('tue'),
    wed: each('wed'),
    thu: each('thu'),
    fri: each('fri'),
    sat: each('sat'),
  };
}
