import { computeOccasionDays } from './compute-occasion-days';
import type { OccasionDayProblem } from './occasion-day-problem.type';
import type { OccasionDayRules } from './occasion-day-rules.type';

/**
 * Whether `date` can take `carcasses` more (the day check at `POST`, contract §5.1):
 * OUTSIDE_HORIZON after the horizon's last day, PAST_CUTOFF before `earliestDate` (today
 * and the past included), CLOSED on a closed day, FULL when fewer carcasses remain than
 * asked; null when it fits. Capacity is only checked here: the hold is at the first
 * payment (#122).
 */
export function checkOccasionDay(
  rules: OccasionDayRules,
  date: string,
  carcasses: number,
): OccasionDayProblem | null {
  const last = rules.horizon.at(-1);
  if (last === undefined || date > last) return 'OUTSIDE_HORIZON';
  const day = computeOccasionDays(rules).days.find((d) => d.date === date);
  if (day === undefined) return 'PAST_CUTOFF';
  if (day.status === 'closed') return 'CLOSED';
  return day.remaining < carcasses ? 'FULL' : null;
}
