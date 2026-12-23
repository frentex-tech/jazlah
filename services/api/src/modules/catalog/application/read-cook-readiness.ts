import type { Clock } from '@common/time/clock.port';
import type { CookSchedule } from '../domain/ports/cook-schedule.port';
import type { CookReadiness } from './cook-readiness.type';
import { toCookReadiness } from './to-cook-readiness';

/** When cooking ordered now can arrive; null while no cook schedule is bound or no day is open. */
export async function readCookReadiness(
  schedule: CookSchedule | null,
  clock: Clock,
): Promise<CookReadiness | null> {
  return schedule === null
    ? null
    : toCookReadiness(await schedule.cookingDay(), clock.now());
}
